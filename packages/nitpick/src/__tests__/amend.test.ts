import { execFileSync } from 'node:child_process';
import { chmod } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isAmending } from '../amend.js';
import { createSnapshot } from '../snapshot.js';
import { git, project, sourcePath, writeFiles } from './support.js';

const CONFIG = `import { config } from '${sourcePath('config.ts')}';
import { decisionLog } from '${sourcePath('rules', 'decision-log.ts')}';
export default config({
  rules: { general: { 'decision-log': decisionLog({ scopes: [/^repo$/] }) } },
});`;

// runs the CLI from sources: node strips types, imports say ".js"
const LOADER = `import { registerHooks } from 'node:module';
registerHooks({
  resolve: (specifier, context, next) =>
    next(
      context.parentURL?.includes('/nitpick/src/') && specifier.startsWith('.')
        ? specifier.replace(/\\.js$/, '.ts')
        : specifier,
      context,
    ),
});`;

const ENTRY = 'decisions/20261011-120000-none-repo-add-thing.md';
const DOC = `---
ticket: none
scope: repo
summary: Add the thing to the repo
why: The thing was missing for users
---

- Add the thing
`;

const repository = async () => {
  const root = await project(CONFIG, { 'loader.mjs': LOADER });
  execFileSync(
    process.execPath,
    ['--import', './loader.mjs', sourcePath('cli.ts'), '--sync'],
    { cwd: root },
  );
  await writeFiles(root, {
    '.git/hooks/commit-msg': `#!/bin/sh
exec "${process.execPath}" --import ./loader.mjs "${sourcePath('cli.ts')}" --check --commit-msg "$1"
`,
  });
  await chmod(join(root, '.git/hooks/commit-msg'), 0o755);
  return root;
};

const change = async (root: string, content: string, files = {}) => {
  await writeFiles(root, { 'a.txt': content, ...files });
  git(root, 'add', '-A');
};

const WITH_ENTRY = { [ENTRY]: DOC };

describe.runIf(process.platform === 'linux')(
  'Commit hook',
  () => {
    it('lets a commit with an entry be amended', async () => {
      const root = await repository();
      await change(root, '1', WITH_ENTRY);
      git(root, 'commit', '-qm', 'first');
      await change(root, '2');

      expect(() =>
        git(root, 'commit', '-q', '--amend', '--no-edit'),
      ).not.toThrow();
    });

    it('lets a later commit with an entry be amended with a new message', async () => {
      const root = await repository();
      git(root, 'commit', '-qm', 'base', '--no-verify', '--allow-empty');
      await change(root, '1', WITH_ENTRY);
      git(root, 'commit', '-qm', 'first');
      await change(root, '2');

      expect(() =>
        git(root, 'commit', '-q', '--amend', '-m', 'again'),
      ).not.toThrow();
    });

    it('rejects a new commit without an entry', async () => {
      const root = await repository();
      await change(root, '1', WITH_ENTRY);
      git(root, 'commit', '-qm', 'first');
      await change(root, '2');

      expect(() => git(root, 'commit', '-qm', '--amend')).toThrow();
    });

    it('rejects amending a commit without an entry', async () => {
      const root = await repository();
      await change(root, '1');
      git(root, 'commit', '-qm', 'first', '--no-verify');
      await change(root, '2');

      expect(() => git(root, 'commit', '-q', '--amend', '--no-edit')).toThrow();
    });
  },
  30_000,
);

describe('Amend detection', () => {
  const tree = (argv: string[]) => async (pid: number) =>
    pid === 30 ? { parent: 20, argv: ['sh'] } : { parent: 1, argv };

  it.each([
    [true, ['git', 'commit', '--amend']],
    [true, ['/usr/bin/git', 'commit', '-m', 'x', '--am']],
    [false, ['git', 'commit', '-qm', '--amend']],
    [false, ['git', 'commit', '--', '--amend']],
    [false, ['bash', '--amend']],
    [true, ['git', '--amend']],
  ])('is %s for %j', async (expected, argv) => {
    expect(await isAmending(30, tree(argv))).toBe(expected);
  });

  it('is false when processes cannot be read', async () => {
    expect(
      await isAmending(30, () => Promise.reject(new Error('no /proc'))),
    ).toBe(false);
  });
});

describe('Staged files of an amend', () => {
  const stagedIn = async (root: string) => {
    const snapshot = await createSnapshot(root, {
      commitMsgFile: 'msg.txt',
      amending: () => Promise.resolve(true),
    });
    return snapshot.contextFor({ id: 'any' }, () => {}).git.stagedAddedFiles;
  };

  it('include what the amended commit already added', async () => {
    const root = await project('', { 'msg.txt': 'x' });
    git(root, 'commit', '-qm', 'base', '--allow-empty');
    await change(root, '1');
    git(root, 'commit', '-qm', 'first');

    expect(await stagedIn(root)).toContain('a.txt');
  });

  it('include everything when the first commit is amended', async () => {
    const root = await project('', { 'msg.txt': 'x' });
    await change(root, '1');
    git(root, 'commit', '-qm', 'first');

    expect(await stagedIn(root)).toContain('a.txt');
  });
});
