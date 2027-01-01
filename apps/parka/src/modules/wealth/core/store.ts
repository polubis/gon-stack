import { atom } from '@repo/react-kit/supa-store';
import type {
  Income,
  IncomeSource,
  Investment,
  Notice,
} from '../domain/models';

export const createStore = () => {
  /** Flips on the first load start; a section shows its skeleton until ready. */
  const $initialized = atom(false);
  const $loading = atom(false);
  const $error = atom<string | null>(null);
  const $ready = atom(false);
  const $sources = atom<IncomeSource[]>([]);
  const $incomes = atom<Income[]>([]);
  const $investments = atom<Investment[]>([]);
  const $notice = atom<Notice | null>(null);

  return {
    $initialized,
    $loading,
    $error,
    $ready,
    $sources,
    $incomes,
    $investments,
    $notice,
  };
};

export type Store = ReturnType<typeof createStore>;
