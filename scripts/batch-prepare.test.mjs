// `node --test scripts/*.test.mjs`, run by PR CI.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./batch-prepare.mjs', import.meta.url));

// inside a git hook `GIT_DIR` and friends would point at the real repo
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
);

const git = (cwd, ...args) =>
  execFileSync(
    'git',
    ['-c', 'user.email=t@t.t', '-c', 'user.name=t', ...args],
    { cwd, env, encoding: 'utf8' },
  ).trim();

/** Clone of a local origin, on a work branch, with a stub `pnpm` on PATH. */
function setup(t, { pnpm = 'exit 0' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'batch-prepare-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const origin = join(dir, 'origin');
  const root = join(dir, 'root');
  git(dir, 'init', '-q', '-b', 'main', origin);
  git(origin, 'commit', '-q', '--allow-empty', '-m', 'first');
  git(dir, 'clone', '-q', origin, root);
  git(root, 'switch', '-q', '-c', 'work');
  git(origin, 'commit', '-q', '--allow-empty', '-m', 'second');
  writeFileSync(join(dir, 'pnpm'), `#!/bin/sh\n${pnpm}\n`);
  chmodSync(join(dir, 'pnpm'), 0o755);
  const run = () =>
    spawnSync(process.execPath, [SCRIPT], {
      cwd: root,
      env: { ...env, PATH: `${dir}${delimiter}${env.PATH}` },
      encoding: 'utf8',
    });
  return { origin, root, run };
}

const branchOf = (result) => /Batch branch: (\S+)/.exec(result.stdout)?.[1];

test('starts a batch branch from fresh main', (t) => {
  const { origin, root, run } = setup(t);

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.match(branchOf(result), /^factory\/batch-\d{4}-\d{2}-\d{2}$/);
  assert.equal(git(root, 'branch', '--show-current'), branchOf(result));
  assert.equal(
    git(root, 'rev-parse', 'HEAD'),
    git(origin, 'rev-parse', 'main'),
  );
});

test('takes the next name when the branch is taken on origin', (t) => {
  const { origin, root, run } = setup(t);
  const first = branchOf(run());
  git(origin, 'branch', first);
  git(root, 'switch', '-q', 'main');
  git(root, 'branch', '-q', '-D', first);

  const result = run();

  assert.equal(branchOf(result), `${first}-b`);
});

test('blocks the command on a dirty tree', (t) => {
  const { root, run } = setup(t);
  writeFileSync(join(root, 'draft.txt'), 'x');

  const result = run();

  assert.equal(result.status, 2);
  assert.match(result.stderr, /tree not clean before start[\s\S]*draft\.txt/);
  assert.equal(git(root, 'branch', '--show-current'), 'work');
});

test('blocks the command when a step fails', (t) => {
  const { root, run } = setup(t, {
    pnpm: '[ "$1" = nitpick ] && echo "rules are stale" && exit 1\nexit 0',
  });

  const result = run();

  assert.equal(result.status, 2);
  assert.match(
    result.stderr,
    /pnpm nitpick --pre-commit[\s\S]*rules are stale/,
  );
  assert.equal(git(root, 'branch', '--show-current'), 'main');
});
