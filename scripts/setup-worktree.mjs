// Makes a fresh git worktree ready for work: `pnpm worktree:setup`.
// Every step is required: the first failure stops the run with its exit code.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const steps = [
  ['install', 'pnpm install --frozen-lockfile'],
  [
    'build packages',
    'pnpm turbo run build --filter="./packages/*" --ui=stream',
  ],
  ['Astro sync', 'pnpm turbo run sync --ui=stream'],
  ['rules sync', 'pnpm nitpick:sync'],
];

for (const [name, command] of steps) {
  console.log(`setup-worktree: ${name}`);
  // shell: true needed on Windows, where pnpm is a pnpm.cmd shim
  const { status } = spawnSync(command, {
    cwd: root,
    shell: true,
    stdio: 'inherit',
  });
  if (status !== 0) {
    console.error(`setup-worktree: "${name}" failed: ${command}`);
    process.exit(status ?? 1);
  }
}
