import { atom } from '@repo/react-kit/supa-store';
import type { Notice } from '../domain/notice';
import { emptyProgress, type Progress } from '../domain/progress';
import type { Ratings } from '../domain/rating';
import type { View } from '../domain/view';

/** `slug` is the address of the link; `null` = the URL holds none that could be one. */
export const createStore = (slug: string | null) => {
  const $view = atom<View>(
    slug ? { status: 'loading' } : { status: 'missing' },
  );
  /** The first read of the visit ran: every successful read counts as a view, so a re-render must not repeat it. */
  const $opened = atom(false);

  /** Password of the link, kept in memory only: exam results are saved through it. */
  const $password = atom<string | null>(null);

  /** Finished reels of the visitor, read after the tree. */
  const $progress = atom<Progress>(emptyProgress());

  /** Ratings the visitor gave, read after the tree. */
  const $ratings = atom<Ratings>({});

  const $notice = atom<Notice | null>(null);

  return { slug, $view, $opened, $password, $progress, $ratings, $notice };
};

export type Store = ReturnType<typeof createStore>;
