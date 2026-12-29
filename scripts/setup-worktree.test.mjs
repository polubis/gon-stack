import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { after, describe, it } from 'node:test';

const script = resolve(import.meta.dirname, 'setup-worktree.mjs');
const root = resolve(import.meta.dirname, '..');
const bin = mkdtempSync(join(tmpdir(), 'setup-worktree-'));
const log = join(bin, 'calls.log');

// Fake `pnpm` on PATH: logs each call, fails the one matching FAIL_ON.
writeFileSync(
  join(bin, 'pnpm'),
  `#!/usr/bin/env node
const args = process.argv.slice(2).join(' ');
require('node:fs').appendFileSync(${JSON.stringify(log)}, process.cwd() + '|' + args + '\\n');
process.exit(process.env.FAIL_ON && args.includes(process.env.FAIL_ON) ? 7 : 0);
`,
);
chmodSync(join(bin, 'pnpm'), 0o755);
writeFileSync(join(bin, 'pnpm.cmd'), '@node "%~dp0pnpm" %*\r\n');
after(() => rmSync(bin, { recursive: true, force: true }));

const setup = (failOn = '') => {
  writeFileSync(log, '');
  const env = { ...process.env, FAIL_ON: failOn };
  const path = Object.keys(env).find((key) => key.toUpperCase() === 'PATH');
  env[path] = `${bin}${delimiter}${env[path]}`;
  const { status, stderr } = spawnSync(process.execPath, [script], {
    cwd: tmpdir(),
    env,
    encoding: 'utf8',
  });
  const calls = readFileSync(log, 'utf8').trim().split('\n');
  return {
    status,
    stderr,
    dirs: new Set(calls.map((call) => call.split('|')[0])),
    commands: calls.map((call) => call.split('|')[1]),
  };
};

describe('Worktree setup works when', () => {
  it('installs, builds packages, syncs Astro and rules from the repo root', () => {
    const { status, commands, dirs } = setup();

    assert.equal(status, 0);
    assert.deepEqual(commands, [
      'install --frozen-lockfile',
      'turbo run build --filter=./packages/* --ui=stream',
      'turbo run sync --ui=stream',
      'nitpick:sync',
    ]);
    assert.deepEqual([...dirs], [root]);
  });

  for (const [step, failOn, ran] of [
    ['install', 'install', 1],
    ['build packages', 'run build', 2],
    ['Astro sync', 'run sync', 3],
    ['rules sync', 'nitpick:sync', 4],
  ]) {
    it(`stops loudly when ${step} fails`, () => {
      const { status, stderr, commands } = setup(failOn);

      assert.equal(status, 7);
      assert.match(stderr, new RegExp(`"${step}" failed`));
      assert.equal(commands.length, ran);
    });
  }
});
