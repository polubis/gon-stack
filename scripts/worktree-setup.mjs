// Part of `pnpm worktree:setup`: env files from the main checkout and git hooks,
// or a clear failure.
import { spawnSync } from 'node:child_process';
import {
  accessSync,
  constants,
  copyFileSync,
  existsSync,
  globSync,
  readFileSync,
  realpathSync,
} from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import husky from 'husky';

/** Without these the app and its tests do not run. */
const REQUIRED_ENV = ['apps/parka/.env'];
const HOOKS = ['pre-commit', 'commit-msg'];

const git = (...args) =>
  spawnSync('git', args, { encoding: 'utf8' }).stdout.trim();

const root = realpathSync(git('rev-parse', '--show-toplevel'));
process.chdir(root);
const main = realpathSync(
  git('worktree', 'list', '--porcelain')
    .split('\n')[0]
    .slice('worktree '.length),
);

const problems = [...copyEnvFiles(), ...(await installHooks())];
if (problems.length) {
  console.error(
    `worktree:setup failed\n${problems.map((p) => `- ${p}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('worktree:setup: env files and git hooks ready');

/** `.worktreeinclude` lists the gitignored files a worktree needs. */
function copyEnvFiles() {
  if (main === root) return [];

  const patterns = readFileSync('.worktreeinclude', 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  for (const file of globSync(patterns, { cwd: main })) {
    if (existsSync(file)) continue;
    copyFileSync(join(main, file), file);
    console.log(`worktree:setup: copied ${file}`);
  }

  return REQUIRED_ENV.filter(
    (file) => existsSync(`${file}.example`) && !existsSync(file),
  ).map(
    (file) =>
      `${file} is missing: create it in ${main} from ${file}.example, then run \`pnpm worktree:setup\` again`,
  );
}

/**
 * husky writes the shared git config first and, when another worktree holds its
 * lock, installs nothing and still exits 0. So: retry, then check the files.
 */
async function installHooks() {
  let error = husky();
  for (let i = 0; i < 20 && error.includes('could not lock'); i++) {
    await sleep(250);
    error = husky();
  }
  if (error) return [`git hooks not installed: ${error.trim()}`];

  const path = git('config', 'core.hooksPath');
  if (path !== '.husky/_')
    return [`git hooks: core.hooksPath is "${path}", expected ".husky/_"`];

  return HOOKS.flatMap((hook) => [`.husky/_/${hook}`, `.husky/${hook}`])
    .filter((file) => !isUsable(file))
    .map((file) => `git hooks: ${file} is missing or not executable`);
}

function isUsable(file) {
  // husky runs `.husky/<hook>` with `sh`, only its stubs need the exec bit
  const mode = file.startsWith('.husky/_/') ? constants.X_OK : constants.R_OK;
  try {
    accessSync(file, mode);
    return true;
  } catch {
    return false;
  }
}
