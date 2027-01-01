// `node --test scripts/*.test.mjs`, run by PR CI.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./worktree-setup.mjs', import.meta.url));

// inside a git hook `GIT_DIR` and friends would point at the real repo
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) => !key.startsWith('GIT_') && key !== 'HUSKY',
  ),
);
const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, env, stdio: 'pipe' });
const write = (root, file, content = '') => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
};

/** A main checkout with a linked worktree, removed after the test. */
const repo = (t, mainFiles = { 'apps/parka/.env': 'MAIN=1' }) => {
  const dir = mkdtempSync(join(tmpdir(), 'worktree-setup-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const main = join(dir, 'main');
  const worktree = join(dir, 'linked');
  write(main, '.gitignore', '.env\n.dev.vars\n');
  write(main, '.worktreeinclude', '# env\napps/*/.env\napps/*/.dev.vars\n');
  write(main, '.husky/pre-commit', 'exit 1\n');
  write(main, '.husky/commit-msg', 'exit 0\n');
  write(main, 'apps/parka/.env.example');
  git(main, 'init', '-q');
  git(main, 'config', 'user.name', 'test');
  git(main, 'config', 'user.email', 'test@example.com');
  git(main, 'add', '.');
  git(main, 'commit', '-qm', 'init');
  git(main, 'worktree', 'add', '-q', worktree);
  for (const [file, content] of Object.entries(mainFiles))
    write(main, file, content);
  return { main, worktree };
};

const setup = (cwd, extra = {}) =>
  spawnSync(process.execPath, [SCRIPT], {
    cwd,
    env: { ...env, ...extra },
    encoding: 'utf8',
  });

test('a new worktree gets the env files and hooks which block a commit', (t) => {
  const { worktree } = repo(t, {
    'apps/parka/.env': 'MAIN=1',
    'apps/parka/.dev.vars': 'VARS=1',
  });

  const { status, stdout, stderr } = setup(worktree);

  assert.equal(status, 0, stderr);
  assert.equal(
    readFileSync(join(worktree, 'apps/parka/.env'), 'utf8'),
    'MAIN=1',
  );
  assert.ok(existsSync(join(worktree, 'apps/parka/.dev.vars')));
  assert.doesNotMatch(stdout, /MAIN=1|VARS=1/);
  assert.throws(() => git(worktree, 'commit', '--allow-empty', '-qm', 'x'));
});

test('an env file of the worktree is kept', (t) => {
  const { worktree } = repo(t);
  write(worktree, 'apps/parka/.env', 'OWN=1');

  assert.equal(setup(worktree).status, 0);
  assert.equal(
    readFileSync(join(worktree, 'apps/parka/.env'), 'utf8'),
    'OWN=1',
  );
});

test('setup fails and says where to create a missing env file', (t) => {
  const { main, worktree } = repo(t, {});

  const { status, stderr } = setup(worktree);

  assert.equal(status, 1);
  assert.match(stderr, /apps\/parka\/\.env is missing: create it in /);
  assert.ok(stderr.includes(main));
});

test('setup fails when husky is switched off', (t) => {
  const { worktree } = repo(t);

  const { status, stderr } = setup(worktree, { HUSKY: '0' });

  assert.equal(status, 1);
  assert.match(stderr, /git hooks not installed: HUSKY=0/);
});

test('setup fails when the git config stays locked', (t) => {
  const { main, worktree } = repo(t);
  write(main, '.git/config.lock');

  const { status, stderr } = setup(worktree);

  assert.equal(status, 1);
  assert.match(stderr, /git hooks not installed: .*could not lock config/);
});

test('setup fails when a hook of the repo is missing', (t) => {
  const { worktree } = repo(t);
  rmSync(join(worktree, '.husky/commit-msg'));

  const { status, stderr } = setup(worktree);

  assert.equal(status, 1);
  assert.match(stderr, /\.husky\/commit-msg is missing/);
});
