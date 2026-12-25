// Picks what PR CI has to run: `node scripts/affected.mjs <base>`.
// Fail safe: anything it cannot place in one workspace runs everything.
//   --format  also check formatting: changed files, or the whole repo
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Read by no build and no test.
const INERT = [
  /^decisions\//,
  /^\.(vscode|cursor)\//,
  /^[^/]+\.md$/,
  /^LICENSE$/,
  /^(apps|packages)\/[^/]+\/(docs\/.+|[^/]+)\.md$/,
];
// Every workspace builds, lints or tests through these.
const SHARED =
  /^packages\/(astro-config|eslint-config|oxlint-config|tailwind-config|typescript-config|vibe-test)\//;
const FORMATTABLE = /\.(ts|tsx|json|yaml|css|js|jsx)$/;

// Workspaces that read files of another one without depending on it.
const readers = (path, dir) => [
  // Port registry test lists the apps folder.
  ...(path.startsWith('apps/') ? ['packages/ports'] : []),
  // uih e2e builds and serves uih-docs.
  ...(dir === 'apps/uih-docs' ? ['packages/uih'] : []),
];

/**
 * @param {string[]} files changed paths, relative to the repo root
 * @param {(dir: string) => string | undefined} nameOf workspace name of a folder
 * @returns {{ all: true, reason: string } | { all: false, names: string[] }}
 */
export const select = (files, nameOf) => {
  if (files.length === 0) return { all: true, reason: 'empty diff' };

  const names = new Set();
  for (const path of files) {
    // nitpick's repo config test loads these.
    if (path.startsWith('.nitpick/')) {
      names.add(nameOf('packages/nitpick'));
      continue;
    }
    if (INERT.some((pattern) => pattern.test(path))) continue;

    const dir = /^(apps|packages)\/[^/]+(?=\/)/.exec(path)?.[0];
    const name = dir && !SHARED.test(path) ? nameOf(dir) : undefined;
    if (!name) return { all: true, reason: path };

    names.add(name);
    for (const reader of readers(path, dir)) names.add(nameOf(reader));
  }
  return { all: false, names: [...names].sort() };
};

const run = (command, args) =>
  execFileSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const manifest = (dir) =>
  existsSync(`${dir}/package.json`)
    ? JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'))
    : undefined;

const changedFiles = (base) => {
  try {
    return run('git', [
      'diff',
      '--name-only',
      '--no-renames',
      '-z',
      `${base}...HEAD`,
    ])
      .split('\0')
      .filter(Boolean);
  } catch {
    return undefined;
  }
};

// Selected workspaces plus everything that depends on them, and which have e2e.
const withDependents = (names) => {
  if (names.length === 0) return [];
  const { packages } = JSON.parse(
    run('pnpm', [
      'exec',
      'turbo',
      'ls',
      '--output=json',
      ...names.map((name) => `--filter=...${name}`),
    ]),
  );
  return packages.items
    .filter(({ name }) => name !== '//')
    .map(({ name, path }) => ({
      name,
      e2e: Boolean(manifest(path)?.scripts?.['test:e2e']),
    }));
};

const main = ([base, ...flags]) => {
  const files = base && !base.startsWith('--') ? changedFiles(base) : undefined;
  const picked = files
    ? select(files, (dir) => manifest(dir)?.name)
    : { all: true, reason: `unresolved base "${base ?? ''}"` };
  const packages = picked.all ? [] : withDependents(picked.names);

  const filters = (list) =>
    list.map(({ name }) => `--filter=${name}`).join(' ');
  const e2e = packages.filter((p) => p.e2e && p.name !== 'parka');
  const outputs = {
    // `run` is false only when nothing at all is affected.
    run: picked.all || packages.length > 0,
    filters: filters(packages),
    e2e: picked.all || e2e.length > 0,
    e2e_filters: picked.all ? '--filter=!parka' : filters(e2e),
    parka: picked.all || packages.some((p) => p.name === 'parka'),
  };

  console.log(
    picked.all
      ? `affected: everything (${picked.reason})`
      : `affected: ${packages.map((p) => p.name).join(', ') || 'nothing'}`,
  );
  const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}`);
  console.log(lines.join('\n'));
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);

  if (!flags.includes('--format')) return;
  const changed = picked.all
    ? undefined
    : files.filter((path) => FORMATTABLE.test(path) && existsSync(path));
  if (changed?.length === 0) return console.log('format: no files to check');
  const { status } = spawnSync(
    'pnpm',
    changed
      ? [
          'exec',
          'prettier',
          '--check',
          '--end-of-line',
          'auto',
          '--ignore-unknown',
          ...changed,
        ]
      : ['format:check'],
    { stdio: 'inherit' },
  );
  process.exit(status ?? 1);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2));
