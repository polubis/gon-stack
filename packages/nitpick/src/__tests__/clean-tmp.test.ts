import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { chmod, copyFile, mkdir, symlink, utimes } from 'node:fs/promises';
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

// the script must never see the temporary files or sessions of this machine
let sandbox: { TMPDIR: string; CLAUDE_CONFIG_DIR: string };
const environment = (env: Record<string, string> = {}) => ({
  ...process.env,
  ...sandbox,
  CLAUDE_CODE_SESSION_ID: '',
  CLEAN_TMP_PROC: '',
  ...env,
});

beforeEach(async () => {
  sandbox = {
    TMPDIR: await tempDir(),
    CLAUDE_CONFIG_DIR: await tempDir(),
  };
});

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
  for (const pid of orphans.splice(0))
    if (alive(pid)) process.kill(pid, 'SIGKILL');
});

const alive = (pid: number) => {
  try {
    return !/\) Z /.test(readFileSync(`/proc/${pid}/stat`, 'utf8'));
  } catch {
    return false;
  }
};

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

const cleanWith = (
  env: Record<string, string>,
  cwd: string,
  ...args: string[]
) => {
  const result = spawnSync('node', [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: environment(env),
  });
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
  return result.stdout;
};

const clean = (cwd: string, ...args: string[]) => cleanWith({}, cwd, ...args);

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
      { cwd: main, stdio: 'ignore', env: environment() },
    );

    expect(present(main, ['.turbo/a'])).toEqual([]);
  });
});

type Fake = {
  argv: string[];
  cwd?: string;
  parent?: number;
  env?: string[];
};

// made up process table, so results do not depend on what runs here
const processTable = async (table: Record<number, Fake> = {}) => {
  const proc = await tempDir();
  await mkdir(join(proc, 'self'));
  await symlink('/', join(proc, 'self', 'cwd'));
  for (const [pid, { argv, cwd = '/', parent = 1, env = [] }] of Object.entries(
    table,
  )) {
    await writeFiles(join(proc, pid), {
      cmdline: argv.join('\0'),
      status: `PPid:\t${parent}\n`,
      environ: env.join('\0'),
    });
    await symlink(cwd, join(proc, pid, 'cwd'));
  }
  return { CLEAN_TMP_PROC: proc };
};

const ROOT = `claude-${process.getuid?.()}`;

// session folder with one file, untouched for two days unless said otherwise
const session = async (name: string, ageHours = 48) => {
  const path = join(sandbox.TMPDIR, ROOT, name);
  await writeFiles(path, { 'scratchpad/a': 'x\n' });
  const time = new Date(Date.now() - ageHours * 3_600_000);
  for (const entry of ['scratchpad/a', 'scratchpad', '.'])
    await utimes(join(path, entry), time, time);
  return path;
};

describe.skipIf(process.platform !== 'linux')('pnpm clean:tmp memory', () => {
  it('removes only session folders that nothing uses and are idle', async () => {
    const { main } = await repo();
    const old = await session('s/1');
    const ended = await session('-home-x/ended');
    const fresh = await session('s/2', 1);
    const open = await session('s/3');
    const named = await session('-home-x/named');
    const resumed = await session('-home-x/resumed');
    const registered = await session('-home-x/registered');
    const scratchpad = await session('s/4');
    const other = join(sandbox.TMPDIR, ROOT, 'bundled-skills');
    await mkdir(other);
    await writeFiles(sandbox.CLAUDE_CONFIG_DIR, {
      'sessions/12.json': '{"sessionId":"cleared"}',
      'sessions/20.json': '{"sessionId":"registered"}',
      'projects/p/registered/subagents/a.jsonl': `${ROOT}/s/4/scratchpad/b`,
    });
    const proc = await processTable({
      10: { argv: ['tail', `${open}/scratchpad/a`] },
      11: { argv: ['mcp'], env: ['CLAUDE_CODE_SESSION_ID=named'] },
      12: { argv: ['claude', '--resume', 'resumed'] },
      20: { argv: ['claude'] },
    });

    const output = cleanWith(proc, main);

    expect([old, ended].filter((path) => existsSync(path))).toEqual([]);
    const kept = [fresh, open, named, resumed, registered, scratchpad, other];
    expect(kept.filter((path) => existsSync(path))).toEqual(kept);
    expect(output).toMatch(/s\/2 .+: active in the last 24h/);
    expect(output).toMatch(/s\/3 .+: used by running process 10/);
    expect(output).toMatch(/registered .+: running session/);
    expect(output).toMatch(/s\/4 .+: scratchpad of a running session/);
    expect(output).toContain(`${other}: not a session folder`);
  });

  it('keeps every session folder when a running agent is unknown', async () => {
    const { main } = await repo();
    const old = await session('s/1');

    const output = cleanWith(
      await processTable({ 10: { argv: ['claude'] } }),
      main,
    );

    expect(existsSync(old)).toBe(true);
    expect(output).toContain('cannot tell the session of running process 10');
  });

  it('removes the Node cache only when no node process runs', async () => {
    const { main } = await repo();
    const cache = join(sandbox.TMPDIR, 'node-compile-cache');
    await writeFiles(cache, { a: 'x\n' });

    const busy = await processTable({ 10: { argv: ['node', 'server.js'] } });
    expect(cleanWith(busy, main)).toMatch(
      /node-compile-cache .+: used by running process 10 \(node\)/,
    );
    expect(existsSync(cache)).toBe(true);

    cleanWith(await processTable({ 10: { argv: ['bash'] } }), main);
    expect(existsSync(cache)).toBe(false);
  });

  it('lists the same items on every dry run and changes nothing', async () => {
    const { main } = await repo();
    const old = await session('s/1');
    await writeFiles(join(sandbox.TMPDIR, 'node-compile-cache'), { a: 'x\n' });
    const proc = await processTable();

    const first = cleanWith(proc, main, '--dry-run');

    expect(first).toContain(`would remove ${old}`);
    expect(first).toContain('node-compile-cache');
    expect(cleanWith(proc, main, '--dry-run')).toBe(first);
    expect(existsSync(old)).toBe(true);
    expect(existsSync(join(sandbox.TMPDIR, 'node-compile-cache/a'))).toBe(true);
  });

  // `workerd` here is a renamed `perl` started by this test: a multicall
  // binary (`sleep` of uutils coreutils) exits when run under another name
  const server = async (root: string, orphaned = true) => {
    const bin = join(root, 'node_modules', 'workerd');
    await mkdir(join(root, 'node_modules'), { recursive: true });
    await copyFile('/usr/bin/perl', bin);
    await chmod(bin, 0o755);
    if (!orphaned) {
      const child = spawn(bin, ['-e', 'sleep 60'], { cwd: root });
      running.push(child);
      return child.pid!;
    }
    const pid = Number(
      spawnSync(
        'sh',
        ['-c', `"$0" -e 'sleep 60' >/dev/null 2>&1 & echo $!`, bin],
        {
          cwd: root,
          encoding: 'utf8',
        },
      ).stdout,
    );
    orphans.push(pid);
    return pid;
  };

  it('stops an orphaned dev server of a worktree', async () => {
    const { base, main } = await repo();
    const tree = worktree(base, main, 'tree');
    const pid = await server(tree);

    expect(clean(main, '--dry-run', '--idle-hours=0')).toContain(
      `would stop workerd ${pid}`,
    );
    expect(alive(pid)).toBe(true);

    expect(clean(main, '--idle-hours=0')).toContain(`stop workerd ${pid}`);
    expect(alive(pid)).toBe(false);
  });

  it('keeps dev servers that are young, owned or outside worktrees', async () => {
    const { base, main } = await repo();
    const tree = worktree(base, main, 'tree');
    const young = await server(tree);
    const owned = await server(join(tree, 'owned'), false);
    const outside = await server(main);

    const byDefault = clean(main);
    const noLimit = clean(main, '--dry-run', '--idle-hours=0');

    expect(byDefault).toMatch(
      new RegExp(`keep workerd ${young} .+: younger than 24h`),
    );
    expect(noLimit).toMatch(
      new RegExp(`keep workerd ${owned} .+: parent process`),
    );
    expect(noLimit).toMatch(
      new RegExp(`keep workerd ${outside} .+: not run from a worktree`),
    );
    expect([young, owned, outside].every(alive)).toBe(true);
  });
});
