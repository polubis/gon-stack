import { CUE_GRACE_MS, CUE_FALLBACK_MS } from '../configuration/constraints';
import type { SoundKind } from '../domain/models';
import { playEffect } from './play';

type Pending = { kind: SoundKind; timer: ReturnType<typeof setTimeout> };

let pending: Pending | null = null;
type Waiter = {
  release: () => void;
  alive: () => boolean;
  timer: ReturnType<typeof setTimeout>;
};

let waiters: Waiter[] = [];
let releasedAt = Number.NEGATIVE_INFINITY;

/** No matchMedia (tests) counts as reduced, like list changes: nothing flashes, so nothing to wait for. */
const reducedMotion = () =>
  typeof window.matchMedia !== 'function' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const flush = (kind: SoundKind) => {
  playEffect(kind);
  releasedAt = Date.now();
  const ready = waiters;
  waiters = [];
  for (const waiter of ready) {
    clearTimeout(waiter.timer);
    waiter.release();
  }
};

/**
 * A create/edit write succeeded: hold its sound until a list row announces
 * (`awaitEffect`) that it scrolled into view and is about to flash, so both
 * land together. Nobody announces within the fallback (no list, no motion):
 * play alone. Other kinds, and reduced motion, play at once.
 */
export const queueEffect = (kind: SoundKind): void => {
  if (kind !== 'create' && kind !== 'edit') return playEffect(kind);
  if (reducedMotion()) return playEffect(kind);
  // Rows that left the page meanwhile (list re-mounted) cannot flash: skip them.
  waiters = waiters.filter((waiter) => waiter.alive());
  if (waiters.length > 0) return flush(kind);
  if (pending) clearTimeout(pending.timer);
  const timer = setTimeout(() => {
    pending = null;
    playEffect(kind);
  }, CUE_FALLBACK_MS);
  pending = { kind, timer };
};

/**
 * Called by a list row once it settled in view. Resolves the moment its
 * effect sound starts (so the caller flashes right then), or after a short
 * grace when no write is behind the change (flash without sound).
 */
export const awaitEffect = (alive: () => boolean = () => true): Promise<void> =>
  new Promise((resolve) => {
    if (pending) {
      const { kind, timer } = pending;
      clearTimeout(timer);
      pending = null;
      playEffect(kind);
      releasedAt = Date.now();
      return resolve();
    }
    // Same change shown by a re-mounted row: its sound already played, flash now.
    if (Date.now() - releasedAt < CUE_GRACE_MS) return resolve();
    const waiter: Waiter = {
      release: resolve,
      alive,
      timer: setTimeout(() => {
        waiters = waiters.filter((w) => w !== waiter);
        resolve();
      }, CUE_GRACE_MS),
    };
    waiters.push(waiter);
  });
