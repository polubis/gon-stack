import { atom } from '@repo/react-kit/supa-store';
import type { View } from '../domain/view';

/** `slug` is the address of the link; `null` = the URL holds none that could be one. */
export const createStore = (slug: string | null) => {
  const $view = atom<View>(
    slug ? { status: 'loading' } : { status: 'missing' },
  );
  /** The first read of the visit ran: every successful read counts as a view, so a re-render must not repeat it. */
  const $opened = atom(false);

  return { slug, $view, $opened };
};

export type Store = ReturnType<typeof createStore>;
