// Removes temporary files and finished git worktrees. Safe next to running
// agents: whatever cannot be proven unused is kept and the reason printed.
// Usage: node scripts/clean-tmp.mjs [--dry-run] [--idle-hours=24]
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
} from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';

const CACHES = new Set([
  '.turbo',
  '.cloudflare',
  '.next',
  '.astro',
  'coverage',
  'playwright-report',
  'test-results',
]);
const NEVER_ENTER = new Set([
  '.git',
  'node_modules',
  '.claude',
  '.evidences',
  'dist',
]);
const ENV_FILES = new Set(['.env', '.dev.vars']);
const AGENTS = new Set([
  'claude',
  'codex',
  'cursor-agent',
  'gemini',
  'opencode',
]);
const SHELLS = new Set(['bash', 'zsh', 'sh', 'fish']);
const UNFINISHED = ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'BISECT_LOG'];

const dryRun = process.argv.includes('--dry-run');
const idleArg = process.argv.find((arg) => arg.startsWith('--idle-hours='));
const idleHours = idleArg ? Number(idleArg.split('=')[1]) : 24;
if (!(idleHours >= 0)) throw new Error(`clean:tmp: bad ${idleArg}`);

const git = (cwd, ...args) =>
  execFileSync('git', ['--no-optional-locks', ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const within = (path, root) => path === root || path.startsWith(root + sep);

const entries = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

const stat = (path) => {
  try {
    return lstatSync(path);
  } catch {
    return undefined;
  }
};

// Bytes a removal frees: hard links (pnpm store) stay on disk.
const size = (path) => {
  const info = stat(path);
  if (!info) return 0;
  if (info.isDirectory())
    return entries(path).reduce(
      (sum, entry) => sum + size(join(path, entry.name)),
      info.blocks * 512 || 0,
    );
  return info.nlink > 1 ? 0 : info.blocks * 512 || info.size;
};

const human = (bytes) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const worktrees = () =>
  git(process.cwd(), 'worktree', 'list', '--porcelain')
    .split('\n\n')
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      const path = lines[0].slice('worktree '.length);
      return {
        path: existsSync(path) ? realpathSync(path) : path,
        locked: lines.some((line) => /^locked( |$)/.test(line)),
      };
    });

const link = (path) => {
  try {
    return readlinkSync(path);
  } catch {
    return undefined;
  }
};

// Linux only; `undefined` = cannot tell what is running.
const processes = () => {
  if (!existsSync('/proc/self/cwd')) return undefined;
  return entries('/proc')
    .filter((entry) => /^\d+$/.test(entry.name))
    .flatMap(({ name }) => {
      const dir = `/proc/${name}`;
      try {
        const argv = readFileSync(`${dir}/cmdline`, 'utf8')
          .split('\0')
          .filter(Boolean);
        const status = readFileSync(`${dir}/status`, 'utf8');
        const paths = [
          link(`${dir}/cwd`),
          ...entries(`${dir}/fd`).map((fd) => link(`${dir}/fd/${fd.name}`)),
        ].filter(Boolean);
        return [
          {
            pid: Number(name),
            parent: Number(/^PPid:\s+(\d+)/m.exec(status)?.[1]),
            argv,
            paths,
          },
        ];
      } catch {
        return [];
      }
    });
};

// `own`: this run and its ancestors. `session`: everything under the agent that
// started it (MCP servers and the like).
const family = (list) => {
  const byPid = new Map(list.map((item) => [item.pid, item]));
  const own = new Set();
  let agent;
  for (
    let item = byPid.get(process.pid);
    item && !own.has(item.pid);
    item = byPid.get(item.parent)
  ) {
    own.add(item.pid);
    if (!agent && AGENTS.has(basename(item.argv[0] ?? ''))) agent = item.pid;
  }
  // walk from the agent: its children include ancestors of this run
  const under = new Set(agent ? [agent] : []);
  for (const pid of under)
    for (const item of list) if (item.parent === pid) under.add(item.pid);
  const session = new Set([...own, ...under]);
  return { own, session };
};

const idleShell = (item, list) =>
  SHELLS.has(basename(item.argv[0] ?? '').replace(/^-/, '')) &&
  item.argv.slice(1).every((arg) => /^-[il]+$/.test(arg)) &&
  !list.some((other) => other.parent === item.pid);

const mentions = (text, path) =>
  text
    .split(path)
    .slice(1)
    .some((rest) => rest === '' || rest[0] === sep);

// Deepest worktree owns the path: a nested one does not make its parent busy.
const owner = (path, trees) =>
  trees
    .filter((tree) => within(path, tree.path))
    .sort((a, b) => b.path.length - a.path.length)[0];

const runningIn = (tree, trees, list, current) => {
  const { own, session } = family(list);
  return list.find((item) => {
    if (tree === current) {
      if (session.has(item.pid) || idleShell(item, list)) return false;
    } else if (own.has(item.pid)) return false;
    return (
      item.paths.some((path) => owner(path, trees) === tree) ||
      item.argv.some(
        (arg) =>
          mentions(arg, tree.path) &&
          !trees.some(
            (other) =>
              other !== tree &&
              within(other.path, tree.path) &&
              mentions(arg, other.path),
          ),
      )
    );
  });
};

const newest = (path) => {
  const info = stat(path);
  if (!info) return 0;
  if (!info.isDirectory()) return info.mtimeMs;
  return entries(path)
    .filter((entry) => entry.name !== 'node_modules' && entry.name !== '.git')
    .reduce(
      (max, entry) => Math.max(max, newest(join(path, entry.name))),
      info.mtimeMs,
    );
};

const gitDir = (tree) =>
  git(tree.path, 'rev-parse', '--absolute-git-dir').trim();

const lastActivity = (tree) => {
  const dir = gitDir(tree);
  return Math.max(
    newest(tree.path),
    ...['HEAD', 'index', 'logs/HEAD'].map(
      (file) => stat(join(dir, file))?.mtimeMs ?? 0,
    ),
  );
};

// Generated local files embed the path of their own checkout.
const sameFile = (path, tree, main) => {
  const other = join(main.path, relative(tree.path, path));
  return (
    existsSync(path) &&
    existsSync(other) &&
    readFileSync(path, 'utf8').replaceAll(tree.path, main.path) ===
      readFileSync(other, 'utf8')
  );
};

const hasFiles = (path) =>
  stat(path)?.isDirectory()
    ? entries(path).some((entry) => hasFiles(join(path, entry.name)))
    : true;

// Ignored content that a finished worktree may lose.
const disposable = (entry, tree, main) => {
  const parts = entry.replace(/\/$/, '').split('/');
  const name = parts.at(-1);
  const here = join(tree.path, ...parts);
  if (name === 'node_modules' || CACHES.has(name)) return true;
  if (name === 'dist') return ['apps', 'packages'].includes(parts[0]);
  if (name === 'next-env.d.ts' || name.endsWith('.tsbuildinfo')) return true;
  if (entry === '.husky/_/') return true;
  if (name === '.evidences') return !hasFiles(here);
  if (ENV_FILES.has(name)) return sameFile(here, tree, main);
  if (entry === '.claude/') {
    const local = join(here, 'settings.local.json');
    return !existsSync(local) || sameFile(local, tree, main);
  }
  return false;
};

const describe = (item) =>
  `running process ${item.pid} (${basename(item.argv[0] ?? '?')})`;

// Reason to keep a worktree, or `undefined` when it is finished.
const unfinished = (tree, { trees, main, current, list }) => {
  if (tree === main) return 'main checkout';
  if (tree === current) return 'current worktree';
  if (tree.locked) return 'locked';
  if (!list) return 'cannot check running processes on this OS';
  const running = runningIn(tree, trees, list, current);
  if (running) return describe(running);
  if (trees.some((other) => other !== tree && within(other.path, tree.path)))
    return 'contains another worktree';
  if (git(tree.path, 'status', '--porcelain', '--untracked-files=normal'))
    return 'uncommitted changes';
  if (git(tree.path, 'rev-list', '-n1', 'HEAD', '--not', '--remotes'))
    return 'unpushed commits';
  if (UNFINISHED.some((file) => existsSync(join(gitDir(tree), file))))
    return 'merge, rebase or bisect in progress';
  if (Date.now() - lastActivity(tree) < idleHours * 3_600_000)
    return `active in the last ${idleHours}h`;
  const extra = git(tree.path, 'status', '--porcelain', '--ignored', '-z')
    .split('\0')
    .filter((line) => line.startsWith('!! '))
    .map((line) => line.slice(3))
    .find((entry) => !disposable(entry, tree, main));
  if (extra) return `has ignored file ${extra}`;
  return undefined;
};

const caches = (tree, trees) => {
  const found = [];
  const visit = (dir) => {
    for (const entry of entries(dir)) {
      if (!entry.isDirectory()) continue;
      const path = join(dir, entry.name);
      if (trees.some((other) => other.path === path)) continue;
      if (existsSync(join(path, '.git'))) continue;
      const parts = relative(tree.path, path).split(sep);
      const appDist =
        parts.length === 3 && parts[0] === 'apps' && parts[2] === 'dist';
      if (CACHES.has(entry.name) || appDist) {
        if (!git(tree.path, 'ls-files', '--', path)) found.push(path);
      } else if (!NEVER_ENTER.has(entry.name)) visit(path);
    }
  };
  visit(tree.path);
  return found;
};

const trees = worktrees().filter((tree) => existsSync(tree.path));
const main = trees[0];
const current = owner(realpathSync(process.cwd()), trees);
const list = processes();
const context = { trees, main, current, list };

const kept = [];
const targets = [];
const finished = [];
for (const tree of trees) {
  const reason = unfinished(tree, context);
  if (!reason) {
    finished.push(tree.path);
    continue;
  }
  if (tree !== main && tree !== current)
    kept.push(`worktree ${tree.path}: ${reason}`);
  const running = list && runningIn(tree, trees, list, current);
  if (running || (!list && tree !== current)) {
    const why = running ? describe(running) : 'cannot check running processes';
    kept.push(`caches of ${tree.path}: ${why}`);
  } else if (
    tree !== current &&
    Date.now() - lastActivity(tree) < idleHours * 3_600_000
  ) {
    kept.push(`caches of ${tree.path}: active in the last ${idleHours}h`);
  } else {
    // Other worktrees replay builds from the main checkout's turbo cache.
    const shared =
      tree === main &&
      list &&
      trees.some(
        (other) => other !== main && runningIn(other, trees, list, current),
      );
    for (const path of caches(tree, trees)) {
      if (shared && path === join(main.path, '.turbo'))
        kept.push(`${path}: shared with a running worktree`);
      else targets.push(path);
    }
  }
}

const all = [...targets, ...finished];
const measure = () => all.reduce((sum, path) => sum + size(path), 0);
const before = measure();
for (const path of all)
  console.log(
    `${dryRun ? 'would remove' : 'remove'} ${path} (${human(size(path))})`,
  );

let failed = 0;
if (!dryRun) {
  for (const path of targets) {
    try {
      rmSync(path, { recursive: true, force: true });
    } catch (error) {
      failed += 1;
      console.warn(`failed ${path}: ${error.message}`);
    }
  }
  for (const path of finished) {
    try {
      // no --force: git itself refuses dirty and locked worktrees
      git(dirname(main.path), '-C', main.path, 'worktree', 'remove', path);
    } catch (error) {
      failed += 1;
      console.warn(`failed ${path}: ${error.message}`);
    }
  }
}

for (const line of kept) console.log(`keep ${line}`);
const after = dryRun ? before : measure();
console.log(
  `size before: ${human(before)}, after: ${human(after)}, freed: ${human(before - after)}`,
);
process.exitCode = failed ? 1 : 0;
