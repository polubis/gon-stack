// `node --test scripts/*.test.mjs`, run by PR CI.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./rules-for.mjs', import.meta.url));

// inside a git hook `GIT_DIR` and friends would point at the real repo
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')),
);

const scoped = (...globs) =>
  `---\npaths:\n${globs.map((glob) => `  - "${glob}"\n`).join('')}---\n\n# Rule\n`;

function repo(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'rules-for-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }
  execFileSync('git', ['init', '-q'], { cwd: root, env });
  return root;
}

const run = (cwd, ...args) =>
  spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd,
    env,
    encoding: 'utf8',
  });

const rules = {
  '.claude/rules/git.md': '## Git\n',
  '.claude/rules/styling.md': scoped('**/*.{tsx,css}'),
  '.claude/rules/supabase.md': scoped('apps/parka/src/server/**'),
};

const printed = (result) =>
  result.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => line.replace('.claude/rules/', ''));

test('prints only always-on rules without paths', (t) => {
  assert.deepEqual(printed(run(repo(t, rules))), ['git.md']);
});

test('adds the rules matching a touched file', (t) => {
  const root = repo(t, rules);

  assert.deepEqual(printed(run(root, 'apps/parka/src/modules/a.tsx')), [
    'git.md',
    'styling.md',
  ]);
  assert.deepEqual(printed(run(root, 'README.md')), ['git.md']);
});

test('joins the rules of several paths, absolute ones too', (t) => {
  const root = repo(t, rules);

  assert.deepEqual(
    printed(
      run(root, join(root, 'a.css'), './apps/parka/src/server/not-yet.ts'),
    ),
    ['git.md', 'styling.md', 'supabase.md'],
  );
});

test('takes a folder named by a task for the files in it', (t) => {
  const root = repo(t, {
    ...rules,
    '.gitignore': 'dist\n',
    'apps/x/src/view.tsx': '',
    'apps/x/dist/built.css': '',
    'apps/y/dist/built.css': '',
  });

  assert.deepEqual(printed(run(root, 'apps/x/')), ['git.md', 'styling.md']);
  assert.deepEqual(printed(run(root, 'apps/y')), ['git.md']);
});

test('fails loudly where there are no rules', (t) => {
  const result = run(repo(t, { 'a.css': '' }), 'a.css');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /nitpick:sync/);
});

test('rejects a path outside the repo', (t) => {
  const result = run(repo(t, rules), '../a.css');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /outside the repo/);
});
