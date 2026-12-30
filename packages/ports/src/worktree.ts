/** Ports of a linked git worktree. Main checkout keeps the classic ones. */
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isApp } from './ports.js';
import { APP_INDEX } from './registry.js';

const BASE = 10_000;
const SLOTS = 500;
const STRIDE = 20;
const E2E_OFFSET = 10;
/** Classic e2e ports are 4321-4327. */
const MAIN_E2E_BASE = 4320;

/** Submodules have a `.git` file too, hence the `worktrees/` check. */
const LINKED_GIT_FILE = /^gitdir: .*[\\/]worktrees[\\/]/;

const linkedRoot = (dir: string): string | null => {
  const git = join(dir, '.git');
  const stats = statSync(git, { throwIfNoEntry: false });
  if (stats) {
    return stats.isFile() && LINKED_GIT_FILE.test(readFileSync(git, 'utf8'))
      ? dir
      : null;
  }
  const parent = dirname(dir);
  return parent === dir ? null : linkedRoot(parent);
};

/** Stable per worktree path; `null` in the main checkout and outside git. */
export const worktreeSlot = (dir: string): number | null => {
  const root = linkedRoot(dir);
  return root === null
    ? null
    : createHash('sha1').update(root).digest().readUInt32BE(0) % SLOTS;
};

export const e2ePort = (mainPort: number, dir: string): number => {
  const slot = worktreeSlot(dir);
  return slot === null
    ? mainPort
    : BASE + slot * STRIDE + E2E_OFFSET + (mainPort - MAIN_E2E_BASE);
};

/** `undefined` leaves the framework default (main checkout, unknown app). */
export const devPort = (app: string, dir: string): number | undefined => {
  const slot = worktreeSlot(dir);
  return slot === null || !isApp(app)
    ? undefined
    : BASE + slot * STRIDE + 1 + APP_INDEX[app];
};
