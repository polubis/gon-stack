// Removes temporary files and finished git worktrees, and frees RAM: idle
// agent session folders, the Node compile cache, orphaned workerd dev servers
// of worktrees. Safe next to running agents: whatever cannot be proven unused
// is kept and the reason printed.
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
import { homedir, tmpdir } from 'node:os';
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
const REAPERS = new Set(['init', 'systemd', 'tini']);
const TICKS_PER_SECOND = 100;
// overridden by tests only: a made up process table
const PROC = process.env.CLEAN_TMP_PROC || '/proc';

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

const read = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
};

// Linux only; `undefined` = cannot tell what is running.
const processes = () => {
  if (!existsSync(`${PROC}/self/cwd`)) return undefined;
  const uptime = Number(read(`${PROC}/uptime`).split(' ')[0]);
  return entries(PROC)
    .filter((entry) => /^\d+$/.test(entry.name))
    .flatMap(({ name }) => {
      const dir = `${PROC}/${name}`;
      try {
        const argv = readFileSync(`${dir}/cmdline`, 'utf8')
          .split('\0')
          .filter(Boolean);
        const status = readFileSync(`${dir}/status`, 'utf8');
        const exe = link(`${dir}/exe`)?.replace(/ \(deleted\)$/, '');
        const paths = [
          link(`${dir}/cwd`),
          ...entries(`${dir}/fd`).map((fd) => link(`${dir}/fd/${fd.name}`)),
        ].filter(Boolean);
        // fields after the command name, which may contain spaces
        const stats = read(`${dir}/stat`).split(') ').at(-1).split(' ');
        const started = Number(stats[19]);
        return [
          {
            pid: Number(name),
            parent: Number(/^PPid:\s+(\d+)/m.exec(status)?.[1]),
            rss: Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1] ?? 0) * 1024,
            argv,
            exe,
            paths,
            env: read(`${dir}/environ`).split('\0').filter(Boolean),
            started,
            ageHours: (uptime - started / TICKS_PER_SECOND) / 3600,
          },
        ];
      } catch {
        return [];
      }
    })
    .sort((a, b) => a.pid - b.pid);
};

const program = (item) => basename(item.exe ?? item.argv[0] ?? '');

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

// Session ids of running agents, and agents whose session cannot be told.
const liveSessions = (list, config) => {
  const ids = new Set();
  const registered = new Set();
  for (const item of list) {
    for (const line of item.env)
      if (line.startsWith('CLAUDE_CODE_SESSION_ID='))
        ids.add(line.slice(line.indexOf('=') + 1));
    item.argv.forEach((arg, index) => {
      const [flag, value = item.argv[index + 1]] = arg.split('=');
      if (flag === '--resume' || flag === '--session-id') ids.add(value);
    });
    try {
      const entry = JSON.parse(
        readFileSync(join(config, 'sessions', `${item.pid}.json`), 'utf8'),
      );
      // a reused pid leaves the file of a finished session behind
      if (!entry.procStart || Number(entry.procStart) === item.started) {
        ids.add(entry.sessionId);
        registered.add(item.pid);
      }
    } catch {
      // not a registered session
    }
  }
  // the command line goes stale when a session is cleared or switched
  const unknown = list.find(
    (item) =>
      basename(item.argv[0] ?? '') === 'claude' && !registered.has(item.pid),
  );
  return {
    ids: [...ids].filter((id) => id && !id.startsWith('-')).sort(),
    unknown,
  };
};

// Transcripts of running sessions, their subagents included.
const transcripts = (config, ids) => {
  const files = (dir) =>
    entries(dir).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return files(path);
      return entry.name.endsWith('.jsonl') ? [path] : [];
    });
  return entries(join(config, 'projects')).flatMap((project) =>
    ids.flatMap((id) => {
      const base = join(config, 'projects', project.name, id);
      return [`${base}.jsonl`, ...files(base)].filter((path) => stat(path));
    }),
  );
};

const newestOfAll = (path) => {
  const info = stat(path);
  if (!info) return 0;
  if (!info.isDirectory()) return info.mtimeMs;
  return entries(path).reduce(
    (max, entry) => Math.max(max, newestOfAll(join(path, entry.name))),
    info.mtimeMs,
  );
};

const uses = (item, path) =>
  item.paths.some((used) => within(used, path)) ||
  [item.exe ?? '', ...item.argv, ...item.env].some((text) =>
    mentions(text, path),
  );

const directories = (dir) =>
  entries(dir)
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(dir, entry.name))
    .sort();

// `<tmp>/claude-<uid>/s/<id>` and `<tmp>/claude-<uid>/<project>/<session>`.
const sessionFolders = ({ tmp, list, trees }) => {
  const config = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
  const live = list && liveSessions(list, config);
  const logs = live ? transcripts(config, live.ids).map(read) : [];
  const keepReason = (path) => {
    if (!list) return 'cannot check running processes on this OS';
    const user = list.find((item) => uses(item, path));
    if (user) return `used by ${describe(user)}`;
    if (live.ids.includes(basename(path))) return 'running session';
    const scratchpad = `${relative(tmp, path)}${sep}scratchpad`;
    if (logs.some((log) => log.includes(scratchpad)))
      return 'scratchpad of a running session';
    if (live.unknown)
      return `cannot tell the session of ${describe(live.unknown)}`;
    if (trees.some((tree) => within(tree.path, path)))
      return 'contains a git worktree';
    if (Date.now() - newestOfAll(path) < idleHours * 3_600_000)
      return `active in the last ${idleHours}h`;
    return undefined;
  };

  const remove = [];
  const keep = [];
  for (const root of directories(tmp)) {
    if (!basename(root).startsWith('claude-')) continue;
    if (stat(root)?.uid !== process.getuid?.()) {
      keep.push(`${root}: owned by another user`);
      continue;
    }
    for (const group of directories(root)) {
      const name = basename(group);
      if (name !== 's' && !name.startsWith('-')) {
        keep.push(`${group}: not a session folder`);
        continue;
      }
      for (const path of directories(group)) {
        const reason = keepReason(path);
        if (reason) keep.push(`${path} (${human(size(path))}): ${reason}`);
        else
          remove.push({
            path,
            why: `session folder, unused and idle over ${idleHours}h`,
          });
      }
    }
  }
  return { remove, keep };
};

// Any node process may read or write it; this run and its launchers do not count.
const compileCache = ({ tmp, list }) => {
  const path = join(tmp, 'node-compile-cache');
  if (!stat(path)?.isDirectory()) return { remove: [], keep: [] };
  const keepReason = () => {
    if (!list) return 'cannot check running processes on this OS';
    const { own } = family(list);
    const user = list.find(
      (item) =>
        !own.has(item.pid) && (program(item) === 'node' || uses(item, path)),
    );
    return user && `used by ${describe(user)}`;
  };
  const reason = keepReason();
  return reason
    ? { remove: [], keep: [`${path} (${human(size(path))}): ${reason}`] }
    : { remove: [{ path, why: 'no node process runs' }], keep: [] };
};

// Dev servers left behind in worktrees of this repo, removed ones included.
const devServers = ({ list, trees, main }) => {
  const stop = [];
  const keep = [];
  const byPid = new Map((list ?? []).map((item) => [item.pid, item]));
  const roots = [
    ...trees.filter((tree) => tree !== main).map((tree) => tree.path),
    join(main.path, '.claude', 'worktrees'),
  ];
  for (const item of list ?? []) {
    if (program(item) !== 'workerd') continue;
    const name = `workerd ${item.pid} (${human(item.rss)})`;
    const from = [item.exe, item.argv[0], ...item.paths].find(
      (path) => path && roots.some((root) => within(path, root)),
    );
    const parent = byPid.get(item.parent);
    const exited =
      item.parent === 1 || (parent && REAPERS.has(program(parent)));
    if (!from) keep.push(`${name}: not run from a worktree`);
    else if (!exited)
      keep.push(`${name}: parent process ${item.parent} still runs`);
    else if (!(item.ageHours >= idleHours))
      keep.push(`${name}: younger than ${idleHours}h`);
    else
      stop.push({
        item,
        line: `${name}: orphaned, older than ${idleHours}h, run from ${from}`,
      });
  }
  return { stop, keep };
};

const alive = (pid) => {
  const state = read(`${PROC}/${pid}/stat`).split(') ').at(-1)[0];
  return state !== undefined && state !== 'Z';
};

const pause = (milliseconds) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);

const terminate = (pid) => {
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    if (!alive(pid)) return;
    process.kill(pid, signal);
    for (let wait = 0; wait < 50 && alive(pid); wait += 1) pause(100);
  }
  if (alive(pid)) throw new Error('still running');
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

const machine = { tmp: realpathSync(tmpdir()), list, trees, main };
const sessions = sessionFolders(machine);
const cache = compileCache(machine);
const servers = devServers(machine);
const temporary = [...sessions.remove, ...cache.remove];
kept.push(...sessions.keep, ...cache.keep, ...servers.keep);

const reasons = new Map([
  ...targets.map((path) => [path, 'build or test cache']),
  ...finished.map((path) => [path, 'finished worktree']),
  ...temporary.map(({ path, why }) => [path, why]),
]);
const all = [...reasons.keys()];
const measure = () => all.reduce((sum, path) => sum + size(path), 0);
const before = measure();
for (const path of all)
  console.log(
    `${dryRun ? 'would remove' : 'remove'} ${path} (${human(size(path))}): ${reasons.get(path)}`,
  );
for (const { line } of servers.stop)
  console.log(`${dryRun ? 'would stop' : 'stop'} ${line}`);

let failed = 0;
if (!dryRun) {
  for (const { item } of servers.stop) {
    try {
      terminate(item.pid);
    } catch (error) {
      failed += 1;
      console.warn(`failed to stop workerd ${item.pid}: ${error.message}`);
    }
  }
  for (const path of [...targets, ...temporary.map(({ path }) => path)]) {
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
