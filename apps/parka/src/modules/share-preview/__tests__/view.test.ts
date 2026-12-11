import { describe, expect, it } from 'vitest';
import type { OpenResult, SharedTree } from '../domain/models';
import { viewOf } from '../domain/view';

const tree: SharedTree = {
  name: 'Kurs',
  expiresAt: null,
  remainingViews: null,
  catalogs: [],
};

describe('what the visitor sees after an answer', () => {
  it.each<[OpenResult, string]>([
    [{ kind: 'ok', tree }, 'ready'],
    [{ kind: 'password-required' }, 'password'],
    [{ kind: 'wrong-password' }, 'password'],
    [{ kind: 'not-found' }, 'missing'],
    [{ kind: 'gone', reason: 'expired' }, 'gone'],
    [{ kind: 'locked', retryAfter: 30 }, 'locked'],
  ])('maps %o to the %s view', (result, status) => {
    expect(viewOf(result, 0).status).toBe(status);
  });

  it('marks a wrong password so the form can say so', () => {
    expect(viewOf({ kind: 'wrong-password' }, 0)).toEqual({
      status: 'password',
      wrong: true,
      busy: false,
    });
  });

  it('ends a lock the given number of seconds from now', () => {
    expect(viewOf({ kind: 'locked', retryAfter: 30 }, 1000)).toEqual({
      status: 'locked',
      until: 31000,
    });
  });
});
