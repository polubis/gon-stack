// `node --test scripts/prune-caches.test.mjs`, run by PR CI.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { selectStale } from './prune-caches.mjs';

const MAIN = 'refs/heads/main';
const sha = (n) => String(n).repeat(40);
const hash = (n) => String(n).repeat(64);
const entry = (key, day, ref = MAIN) => ({
  key,
  ref,
  created_at: `2026-12-0${day}T00:00:00Z`,
});
const stale = (caches, openPrs = []) =>
  selectStale(caches, new Set(openPrs)).map(({ key }) => key);

test('the two newest Turbo caches of each job on main survive', () => {
  const job = (scope, n) => `turbo-Linux-${scope}-${hash('a')}-${sha(n)}`;
  const caches = [1, 2, 3].flatMap((n) => [
    entry(job('checks', n), n),
    entry(job('e2e-parka', n), n),
  ]);

  assert.deepEqual(stale(caches), [job('checks', 1), job('e2e-parka', 1)]);
});

test('an open PR keeps only its newest cache of a job', () => {
  const key = (n) => `turbo-Linux-checks-${hash('a')}-${sha(n)}`;
  const ref = 'refs/pull/7/merge';

  assert.deepEqual(stale([entry(key(1), 1, ref), entry(key(2), 2, ref)], [7]), [
    key(1),
  ]);
});

test('a closed PR loses all its caches', () => {
  const key = `turbo-Linux-checks-${hash('a')}-${sha(1)}`;

  assert.deepEqual(stale([entry(key, 1, 'refs/pull/7/merge')]), [key]);
});

test('older CodeQL overlay databases go', () => {
  const key = (n) =>
    `codeql-overlay-base-database-2-c8-javascript-2.27.7-${sha(n)}-5${n}-1`;

  assert.deepEqual(stale([1, 2, 3].map((n) => entry(key(n), n))), [key(1)]);
});

test('two newest pnpm stores stay, caches of setup-node go', () => {
  const store = (n) => `pnpm-store-Linux-X64-${hash(n)}`;
  const legacy = `node-cache-Linux-x64-pnpm-${hash(4)}`;

  assert.deepEqual(
    stale([...[1, 2, 3].map((n) => entry(store(n), n)), entry(legacy, 9)]),
    [legacy, store(1)],
  );
});

test('unknown caches are left alone', () => {
  assert.deepEqual(stale([1, 2, 3].map((n) => entry(`other-${n}`, n))), []);
});
