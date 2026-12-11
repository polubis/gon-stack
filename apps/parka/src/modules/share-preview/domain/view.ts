import type { OpenResult, SharedTree } from './models';

/** What the visitor sees: one state at a time. */
export type View =
  | { status: 'loading' }
  | { status: 'password'; wrong: boolean; busy: boolean }
  | { status: 'locked'; until: number }
  | { status: 'ready'; tree: SharedTree }
  | { status: 'missing' }
  | { status: 'gone'; reason: 'expired' | 'exhausted' }
  | { status: 'failed' };

/** The view an answer leads to; `now` dates the end of a lock. */
export const viewOf = (result: OpenResult, now: number): View => {
  switch (result.kind) {
    case 'ok':
      return { status: 'ready', tree: result.tree };
    case 'password-required':
      return { status: 'password', wrong: false, busy: false };
    case 'wrong-password':
      return { status: 'password', wrong: true, busy: false };
    case 'not-found':
      return { status: 'missing' };
    case 'gone':
      return { status: 'gone', reason: result.reason };
    case 'locked':
      return { status: 'locked', until: now + result.retryAfter * 1000 };
  }
};
