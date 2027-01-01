// `node scripts/rules-for.mjs <file or folder>...`, run at the repo root: prints
// the rule files which apply to those paths, always-on rules included.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { matchesGlob, relative, resolve, sep } from 'node:path';

const RULES = '.claude/rules';

if (!existsSync(RULES)) {
  console.error(
    `rules-for: no ${RULES} here, run at the repo root after \`pnpm nitpick:sync\``,
  );
  process.exit(1);
}

const targets = process.argv.slice(2).flatMap(filesOf);

for (const name of readdirSync(RULES).sort()) {
  if (!name.endsWith('.md')) continue;
  const globs = globsOf(readFileSync(`${RULES}/${name}`, 'utf8'));
  const applies =
    !globs.length ||
    targets.some((path) => globs.some((glob) => matchesGlob(path, glob)));
  if (applies) console.log(`${RULES}/${name}`);
}

/** A folder stands for the files in it, a file not yet written for itself. */
function filesOf(input) {
  const path = relative('.', resolve(input)).split(sep).join('/');
  if (path.startsWith('..')) {
    console.error(`rules-for: ${input} is outside the repo`);
    process.exit(1);
  }
  if (!existsSync(input) || !statSync(input).isDirectory()) return [path];
  const { stdout } = spawnSync(
    'git',
    ['ls-files', '-z', '-co', '--exclude-standard', '--', path || '.'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  return [path, ...stdout.split('\0').filter(Boolean)];
}

/** `paths` of the frontmatter as nitpick writes it. None = always loaded. */
function globsOf(text) {
  const head = /^---\r?\npaths:\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return [...head.matchAll(/^ {2}- (".*")\r?$/gm)].map(([, glob]) =>
    JSON.parse(glob),
  );
}
