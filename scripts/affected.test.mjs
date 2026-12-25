import assert from 'node:assert/strict';
import { test } from 'node:test';
import { select } from './affected.mjs';

const workspaces = {
  'apps/kdebek': 'kdebek',
  'apps/uih-docs': 'uih-docs',
  'packages/nitpick': '@repo/nitpick',
  'packages/ports': '@repo/ports',
  'packages/react-kit': '@repo/react-kit',
  'packages/uih': '@repo/uih',
};
const pick = (...files) => select(files, (dir) => workspaces[dir]);
const some = (...names) => ({ all: false, names });

test('docs only change selects nothing', () => {
  assert.deepEqual(
    pick('README.md', 'decisions/a.md', 'apps/kdebek/docs/a.md'),
    some(),
  );
});

test('app change selects the app and the port registry', () => {
  assert.deepEqual(pick('apps/kdebek/src/a.ts'), some('@repo/ports', 'kdebek'));
});

test('package change selects the package', () => {
  assert.deepEqual(
    pick('packages/react-kit/src/a.ts'),
    some('@repo/react-kit'),
  );
});

test('uih docs change also selects uih, whose e2e serves them', () => {
  assert.deepEqual(
    pick('apps/uih-docs/src/a.mdx'),
    some('@repo/ports', '@repo/uih', 'uih-docs'),
  );
});

test('nitpick config change selects nitpick', () => {
  assert.deepEqual(pick('.nitpick/config.ts'), some('@repo/nitpick'));
});

test('markdown imported by the code still counts', () => {
  assert.deepEqual(
    pick('apps/kdebek/src/guide.md'),
    some('@repo/ports', 'kdebek'),
  );
});

for (const path of [
  'pnpm-lock.yaml',
  'package.json',
  'turbo.json',
  'pnpm-workspace.yaml',
  '.prettierrc',
  '.github/workflows/pr-ci.yml',
  '.husky/pre-commit',
  'scripts/audit.mjs',
  'packages/typescript-config/base.json',
  'packages/vibe-test/src/config.ts',
  'apps/removed-app/package.json',
]) {
  test(`${path} selects everything`, () => {
    assert.deepEqual(pick('apps/kdebek/src/a.ts', path), {
      all: true,
      reason: path,
    });
  });
}

test('empty diff selects everything', () => {
  assert.equal(pick().all, true);
});
