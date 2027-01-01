// Hook of the `/factory-batch` command (see `.nitpick/config.ts`): prepares the
// batch branch from fresh main before the model reads the command. Its stdout
// reaches the model; exit 2 blocks the command and shows stderr to the user.
import { spawnSync } from 'node:child_process';

const BLOCK = 2;
const start = new Date();

const run = (command, ...args) => {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
    throw new Error(
      `\`${[command, ...args].join(' ')}\` failed\n${output.slice(-2000) || result.error?.message}`,
    );
  }
  return result.stdout.trim();
};

const requireCleanTree = (when) => {
  const changes = run('git', 'status', '--porcelain');
  if (changes) throw new Error(`tree not clean ${when}:\n${changes}`);
};

const freeBranch = () => {
  const day = [start.getFullYear(), start.getMonth() + 1, start.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const taken = [
    run('git', 'branch', '--format=%(refname:short)'),
    run('git', 'ls-remote', '--heads', 'origin'),
  ]
    .join('\n')
    .split('\n')
    .map((line) => line.replace(/^.*refs\/heads\//, ''));
  const base = `factory/batch-${day}`;
  const suffixes = ['', ...'bcdefghijklmnopqrstuvwxyz'].map((letter) =>
    letter ? `-${letter}` : '',
  );
  const name = suffixes
    .map((suffix) => `${base}${suffix}`)
    .find((candidate) => !taken.includes(candidate));
  if (!name) throw new Error(`no free branch name for ${base}`);
  return name;
};

try {
  process.chdir(run('git', 'rev-parse', '--show-toplevel'));
  requireCleanTree('before start');
  run('git', 'checkout', 'main');
  run('git', 'pull', '--rebase', 'origin', 'main');
  run('pnpm', 'clean:tmp');
  run('pnpm', 'nitpick:sync');
  // not `nitpick:check`: it asks a clean tree for a new decision entry
  run('pnpm', 'nitpick', '--pre-commit');
  requireCleanTree('after nitpick sync');
  const branch = freeBranch();
  run('git', 'switch', '-c', branch);
  console.log(
    `Prepared. Start: ${start.toISOString()}. Batch branch: ${branch}`,
  );
} catch (error) {
  console.error(`batch-prepare: ${error.message}`);
  process.exit(BLOCK);
}
