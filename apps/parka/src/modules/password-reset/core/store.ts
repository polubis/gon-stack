import { atom } from '@repo/react-kit/supa-store';
import type { ResetResult } from '../domain/models';

export const createStore = () => {
  const $pending = atom(false);
  /** Answer to the last submit; `null` before one and while it runs. */
  const $result = atom<ResetResult | null>(null);

  return { $pending, $result };
};

export type Store = ReturnType<typeof createStore>;
