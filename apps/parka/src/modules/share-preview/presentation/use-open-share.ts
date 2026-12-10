import { useCallback, useEffect, useRef, useState } from 'react';
import type { OpenResult, SharedTree } from '../domain/models';
import { openShare } from '../integration/repository';

export type View =
  | { status: 'loading' }
  | { status: 'password'; wrong: boolean; busy: boolean }
  | { status: 'locked'; until: number }
  | { status: 'ready'; tree: SharedTree }
  | { status: 'missing' }
  | { status: 'gone'; reason: 'expired' | 'exhausted' }
  | { status: 'failed' };

const fromResult = (result: OpenResult): View => {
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
      return { status: 'locked', until: Date.now() + result.retryAfter * 1000 };
  }
};

/**
 * Opens the link once per visit: every successful open is one counted view, so
 * the first read runs once (never twice on a re-render) and only an explicit
 * retry or password try reads again.
 */
export const useOpenShare = (slug: string | null) => {
  const [view, setView] = useState<View>(
    slug ? { status: 'loading' } : { status: 'missing' },
  );
  const started = useRef(false);

  const run = useCallback(
    async (password?: string) => {
      if (!slug) return setView({ status: 'missing' });
      try {
        setView(
          password
            ? { status: 'password', wrong: false, busy: true }
            : { status: 'loading' },
        );
        setView(fromResult(await openShare(slug, password)));
      } catch {
        setView({ status: 'failed' });
      }
    },
    [slug],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  return { view, open: run };
};
