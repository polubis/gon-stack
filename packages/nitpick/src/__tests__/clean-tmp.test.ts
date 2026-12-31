import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { git, initRepo, tempDir, writeFiles } from './support.js';

const script = join(import.meta.dirname, '../../../../scripts/clean-tmp.mjs');

const CACHES = [
  '.turbo/a',
  'apps/x/.astro/a',
  'apps/x/.cloudflare/a',
  'apps/x/.next/a',
  'apps/x/coverage/a',
  'apps/x/playwright-report/a',
  'apps/x/test-results/a',
  'apps/x/dist/a',
];
const KEPT = [
  'node_modules/a',
  'packages/y/dist/a',
  'apps/x/.env',
  'apps/x/.dev.vars',
  '.claude/a',
  '.evidences/a',
];

// no user or system git config: identity, hooks, excludes
beforeEach(() => {
  vi.stubEnv('GIT_CONFIG_GLOBAL', '/dev/null');
  vi.stubEnv('GIT_CONFIG_NOSYSTEM', '1');
  vi.stubEnv('XDG_CONFIG_HOME', '/dev/null');
});

const running: ReturnType<typeof spawn>[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const child of running.splice(0)) child.kill('SIGKILL');
  for (const pid of orphans.splice(0)) process.kill(pid, 'SIGKILL');
});

const orphans: number[] = [];
// reparented to init: not a child of whatever agent runs these tests
const stranger = (cwd: string) =>
  orphans.push(
    Number(
      spawnSync('sh', ['-c', 'sleep 60 >/dev/null 2>&1 & echo $!'], {
        cwd,
        encoding: 'utf8',
      }).stdout,
    ),
  );

const files = (paths: string[]) =>
  Object.fromEntries(paths.map((path) => [path, 'x\n']));

// main checkout with a pushed `main`, inside its own parent directory
const repo = async () => {
  const base = await tempDir();
  const main = join(base, 'main');
  await writeFiles(main, {
    'readme.md': 'x\n',
    'coverage-docs/coverage/tracked.md': 'x\n',
    '.gitignore': [
      'node_modules',
      'dist/',
      '.turbo',
      '.astro',
      '.cloudflare',
      '.next',
      '/apps/x/coverage',
      'playwright-report',
      'test-results',
      '.env',
      '.dev.vars',
      '.claude',
      '.evidences',
      '*.local',
    ].join('\n'),
  });
  initRepo(main);
  git(main, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  git(main, 'add', '-A');
  git(main, 'commit', '-m', 'init');
  git(main, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  return { base, main };
};

const worktree = (base: string, main: string, name: string) => {
  const path = join(base, name);
  git(main, 'worktree', 'add', '-b', name, path);
  return path;
};

const clean = (cwd: string, ...args: string[]) => {
  const result = spawnSync('node', [script, ...args], {
    cwd,
    encoding: 'utf8',
  });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
  return result.stdout;
};

const present = (root: string, paths: string[]) =>
  paths.filter((path) => existsSync(join(root, path)));

describe.skipIf(process.platform !== 'linux')('pnpm clean:tmp', () => {
  it('removes only temporary files and reports the freed size', async () => {
    const { main } = await repo();
    await writeFiles(main, files([...CACHES, ...KEPT]));

    const output = clean(main);

    expect(present(main, CACHES)).toEqual([]);
    expect(present(main, KEPT)).toEqual(KEPT);
    expect(present(main, ['coverage-docs/coverage/tracked.md'])).toHaveLength(
      1,
    );
    expect(output).toMatch(/size before: .+, after: 0.0 KB, freed: /);
  });

  it('can be run twice', async () => {
    const { main } = await repo();
    await writeFiles(main, files(CACHES));

    clean(main);

    expect(clean(main)).toContain('freed: 0.0 KB');
  });

  it('changes nothing on a dry run', async () => {
    const { main } = await repo();
    await writeFiles(main, files(CACHES));

    expect(clean(main, '--dry-run')).toContain('would remove');
    expect(present(main, CACHES)).toEqual(CACHES);
  });

  it('removes a finished worktree and keeps its branch', async () => {
    const { base, main } = await repo();
    const done = worktree(base, main, 'done');
    // generated settings name the checkout they belong to
    for (const root of [main, done])
      await writeFiles(root, {
        '.claude/settings.local.json': `node ${root}/bin.js`,
      });
    await writeFiles(done, files(['node_modules/a', '.turbo/a']));

    clean(main, '--idle-hours=0');

    expect(existsSync(done)).toBe(false);
    const branches = spawnSync('git', ['branch', '--list', 'done'], {
      cwd: main,
      encoding: 'utf8',
    });
    expect(branches.stdout).toContain('done');
  });

  it('keeps worktrees that still hold work', async () => {
    const { base, main } = await repo();
    const dirty = worktree(base, main, 'dirty');
    await writeFiles(dirty, files(['new.ts']));
    const unpushed = worktree(base, main, 'unpushed');
    git(unpushed, 'commit', '--allow-empty', '-m', 'local');
    const locked = worktree(base, main, 'locked');
    git(main, 'worktree', 'lock', locked);
    const secret = worktree(base, main, 'secret');
    await writeFiles(secret, files(['apps/x/.env']));
    const proof = worktree(base, main, 'proof');
    await writeFiles(proof, files(['.evidences/a']));
    const busy = worktree(base, main, 'busy');
    await writeFiles(busy, files(['.turbo/a']));
    running.push(spawn('sleep', ['60'], { cwd: busy }));

    const output = clean(main, '--idle-hours=0');

    const all = [dirty, unpushed, locked, secret, proof, busy];
    expect(all.filter((path) => existsSync(path))).toEqual(all);
    expect(present(busy, ['.turbo/a'])).toHaveLength(1);
    expect(output).toContain(`${dirty}: uncommitted changes`);
    expect(output).toContain(`${unpushed}: unpushed commits`);
    expect(output).toContain(`${locked}: locked`);
    expect(output).toContain(`${secret}: has ignored file`);
    expect(output).toContain(`${busy}: running process`);
  });

  it('keeps a recently used worktree and its caches by default', async () => {
    const { base, main } = await repo();
    const fresh = worktree(base, main, 'fresh');
    await writeFiles(fresh, files(['.turbo/a']));

    const output = clean(main);

    expect(present(fresh, ['.turbo/a'])).toHaveLength(1);
    expect(output).toContain(`${fresh}: active in the last 24h`);
  });

  it('keeps caches and the shared turbo cache while others run', async () => {
    const { base, main } = await repo();
    const busy = worktree(base, main, 'busy');
    await writeFiles(main, files(['.turbo/a', 'apps/x/.astro/a']));
    running.push(spawn('sleep', ['60'], { cwd: busy }));

    clean(main);

    expect(present(main, ['.turbo/a', 'apps/x/.astro/a'])).toEqual([
      '.turbo/a',
    ]);
  });

  it('keeps caches of a checkout where something else runs', async () => {
    const { main } = await repo();
    await writeFiles(main, files(['.turbo/a']));
    stranger(main);

    expect(clean(main)).toContain('running process');
    expect(present(main, ['.turbo/a'])).toHaveLength(1);
  });

  it('ignores processes of the agent that runs it', async () => {
    const { main } = await repo();
    await writeFiles(main, files(['.turbo/a']));

    // stands for an agent with a helper (MCP server) in the same checkout
    spawnSync(
      'bash',
      [
        '-c',
        `exec -a claude bash -c 'bash -c "sleep 30 & node ${script}; kill \\$!"; true'`,
      ],
      { cwd: main, stdio: 'ignore' },
    );

    expect(present(main, ['.turbo/a'])).toEqual([]);
  });
});
