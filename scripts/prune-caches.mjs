// Deletes superseded GitHub Actions caches, so GitHub never has to evict at the
// 10 GB limit. `--dry-run` only lists. Needs `gh` and `GH_TOKEN`.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const MAIN = 'refs/heads/main';

// Newest entries kept per ref and family. `main` keeps a spare one. A family is
// the key without its per-run suffix. Unknown keys are left alone.
const FAMILIES = [
  { suffix: /-[0-9a-f]{40}$/, prefix: 'turbo-', main: 2, other: 1 },
  { suffix: /-[0-9a-f]{64}$/, prefix: 'pnpm-store-', main: 2, other: 1 },
  {
    suffix: /-[0-9a-f]{40}-\d+-\d+$/,
    prefix: 'codeql-overlay-base-database-',
    main: 2,
    other: 1,
  },
  // Written by `setup-node` before `pnpm-store-cache`: nothing restores them.
  {
    suffix: /-[0-9a-f]{64}$/,
    prefix: 'node-cache-',
    main: 0,
    other: 0,
  },
];

export const selectStale = (caches, openPrs) => {
  const kept = new Map();
  return [...caches]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .filter(({ key, ref }) => {
      const pr = /^refs\/pull\/(\d+)\//.exec(ref)?.[1];
      if (pr && !openPrs.has(Number(pr))) return true;
      const family = FAMILIES.find(({ prefix }) => key.startsWith(prefix));
      if (!family) return false;
      const group = `${ref} ${key.replace(family.suffix, '')}`;
      const count = (kept.get(group) ?? 0) + 1;
      kept.set(group, count);
      return count > (ref === MAIN ? family.main : family.other);
    });
};

const gh = (...args) =>
  execFileSync('gh', ['api', ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });

const list = (path, jq) =>
  gh('--paginate', path, '--jq', `${jq} | @json`)
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

const size = (caches) =>
  `${(caches.reduce((sum, c) => sum + c.size_in_bytes, 0) / 1e9).toFixed(2)} GB in ${caches.length} entries`;

const main = () => {
  const dryRun = process.argv.includes('--dry-run');
  const repo = `repos/${process.env.GITHUB_REPOSITORY ?? '{owner}/{repo}'}`;
  // Caches before PRs: a PR opened in between cannot look closed.
  const caches = list(
    `${repo}/actions/caches?per_page=100`,
    '.actions_caches[]',
  );
  const openPrs = new Set(
    list(`${repo}/pulls?state=open&per_page=100`, '.[].number'),
  );
  const stale = selectStale(caches, openPrs);

  console.log(`before: ${size(caches)}`);
  for (const { id, key, ref } of stale) {
    console.log(`${dryRun ? 'would delete' : 'delete'} ${ref} ${key}`);
    if (dryRun) continue;
    try {
      gh('--method', 'DELETE', `${repo}/actions/caches/${id}`);
    } catch (error) {
      // GitHub may have evicted it since the listing.
      if (!String(error.stderr).includes('HTTP 404')) throw error;
    }
  }
  const gone = new Set(stale.map(({ id }) => id));
  console.log(`stale: ${size(stale)}`);
  console.log(
    `${dryRun ? 'would remain' : 'remaining'}: ${size(caches.filter(({ id }) => !gone.has(id)))}`,
  );
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
