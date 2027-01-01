import { atom } from '@repo/react-kit/supa-store';
import type { Notice, WealthData, Write } from '../domain/models';

export const createStore = () => {
  /** What the server confirmed. */
  const $data = atom<WealthData>({ sources: [], incomes: [], investments: [] });
  const $ready = atom(false);
  const $loading = atom(false);
  const $error = atom<string | null>(null);
  /** Writes on their way, shown on top of `$data`. */
  const $pending = atom<Write[]>([]);
  /** Tickets whose form is still open: it covers the list, so the change waits. */
  const $held = atom<string[]>([]);
  const $failed = atom<string[]>([]);
  const $notice = atom<Notice | null>(null);

  return {
    $data,
    $ready,
    $loading,
    $error,
    $pending,
    $held,
    $failed,
    $notice,
  };
};

export type Store = ReturnType<typeof createStore>;
