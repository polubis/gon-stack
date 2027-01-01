import { todayDay } from '@/shared/period/period';
import { MOCK_DELAY_MS } from '../configuration/constraints';
import { applyChange } from '../domain/changes';
import type { Change, WealthData } from '../domain/models';
import { buildSeed } from './seed';

/**
 * The boundary of the module. Until the backend exists this is an in-app mock
 * holding the data in memory; the backend work replaces these two functions.
 *
 * Query params of the page steer it, to show every state:
 * - `wealth-delay=2000`  answer time in ms,
 * - `wealth-data=empty`  start with nothing,
 * - `wealth-fail=load,save,delete`  the first call of each listed kind fails,
 *   so its retry succeeds.
 */
type Call = 'load' | 'save' | 'delete';

let data: WealthData | null = null;
const failed = new Set<Call>();

const param = (name: string): string | null =>
  new URLSearchParams(window.location.search).get(name);

const answer = async (call: Call): Promise<WealthData> => {
  const wanted = param('wealth-fail')?.split(',').includes(call) ?? false;
  const delay = Number(param('wealth-delay') ?? MOCK_DELAY_MS);
  data ??=
    param('wealth-data') === 'empty'
      ? { sources: [], incomes: [], investments: [] }
      : buildSeed(todayDay());
  await new Promise<void>((resolve) => setTimeout(resolve, delay));
  if (wanted && !failed.has(call)) {
    failed.add(call);
    throw new Error('Serwer testowy: wymuszony błąd.');
  }
  return data;
};

export const fetchWealth = async (): Promise<WealthData> =>
  structuredClone(await answer('load'));

export const saveChange = async (change: Change): Promise<void> => {
  const current = await answer(
    change.type.startsWith('delete-') ? 'delete' : 'save',
  );
  data = applyChange(data ?? current, change);
};

/** Forgets the mock data: every test starts from the seed. */
export const resetWealthMock = (): void => {
  data = null;
  failed.clear();
};
