import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { devPort, e2ePort, worktreeSlot } from './worktree.js';

const root = mkdtempSync(join(tmpdir(), 'ports-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** A checkout on disk; returns an app folder inside it. */
const checkout = (name: string, gitFile: string | null): string => {
  const app = join(root, name, 'apps', 'parka');
  mkdirSync(app, { recursive: true });
  if (gitFile === null) mkdirSync(join(root, name, '.git'));
  else writeFileSync(join(root, name, '.git'), gitFile);
  return app;
};

const main = checkout('main', null);
const first = checkout('first', 'gitdir: /repo/.git/worktrees/first\n');
const second = checkout('second', 'gitdir: /repo/.git/worktrees/second\n');
const submodule = checkout('sub', 'gitdir: /repo/.git/modules/sub\n');

describe('worktree ports', () => {
  it('keeps the classic ports in the main checkout', () => {
    expect(e2ePort(4325, main)).toBe(4325);
    expect(devPort('parka', main)).toBeUndefined();
  });

  it('keeps the classic ports in a submodule', () => {
    expect(e2ePort(4325, submodule)).toBe(4325);
  });

  it('gives two worktrees different ports', () => {
    expect(e2ePort(4325, first)).not.toBe(e2ePort(4325, second));
    expect(devPort('parka', first)).not.toBe(devPort('parka', second));
  });

  it('gives the same worktree the same ports on every run', () => {
    expect(worktreeSlot(first)).toBe(worktreeSlot(join(root, 'first')));
  });

  it('gives every server of one worktree its own port', () => {
    const e2e = [4321, 4322, 4323, 4324, 4325, 4326, 4327].map((port) =>
      e2ePort(port, first),
    );
    const dev = ['content-maker', 'kdebek', 'parka', 'uih-docs'].map((app) =>
      devPort(app, first)!,
    );
    const ports = [...e2e, ...dev];

    expect(new Set(ports).size).toBe(ports.length);
    expect(Math.min(...ports)).toBeGreaterThanOrEqual(10_000);
    expect(Math.max(...ports)).toBeLessThan(20_000);
  });

  it('leaves an unknown app on the framework default', () => {
    expect(devPort('web', first)).toBeUndefined();
  });
});
