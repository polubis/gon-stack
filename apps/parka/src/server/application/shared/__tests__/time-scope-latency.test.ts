// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseServer } from '@/shared/data-sources/supabase-server';

const LATENCY_MS = 25;
const OCCURRENCES = 250;

type Row = Record<string, unknown>;

let tables: Record<string, Row[]> = {};
let updatedIds: string[] = [];
let deletedIds: string[] = [];
let removedFiles: string[] = [];

const later = <T>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), LATENCY_MS));

/** Every round trip costs fixed latency, like a real network call. */
const query = (table: string) => {
  let op = 'select';
  const eqs: [string, unknown][] = [];
  const ins: [string, string[]][] = [];
  const done = () => {
    if (op !== 'select') return later({ data: null, error: null });
    const rows = (tables[table] ?? []).filter(
      (row) =>
        eqs.every(([column, value]) => row[column] === value) &&
        ins.every(([column, values]) => values.includes(String(row[column]))),
    );
    return later({ data: rows, error: null });
  };
  const chain: Record<string, unknown> = {
    select: () => chain,
    update: () => ((op = 'update'), chain),
    delete: () => ((op = 'delete'), chain),
    eq: (column: string, value: unknown) => (eqs.push([column, value]), chain),
    in: (column: string, values: string[]) => {
      ins.push([column, values]);
      if (table === 'time_tasks' && op === 'update') updatedIds.push(...values);
      if (table === 'time_tasks' && op === 'delete') deletedIds.push(...values);
      return chain;
    },
    maybeSingle: () =>
      done().then(({ data }) => ({ data: data?.[0] ?? null, error: null })),
    then: (resolve: (value: unknown) => unknown) => done().then(resolve),
  };
  return chain;
};

const db = {
  from: query,
  storage: {
    from: () => ({
      remove: (paths: string[]) => (
        removedFiles.push(...paths),
        later({ data: null, error: null })
      ),
    }),
  },
} as unknown as SupabaseServer;

const { deleteTaskSeries, deleteTimeTasks, editTaskSeries } =
  await import('../time-scope');

const day = (i: number) =>
  new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);

const IDS = Array.from({ length: OCCURRENCES }, (_, i) => `r-1:${day(i)}`);

const RULE: Row = {
  id: 'r-1',
  user_id: 'u-1',
  title: 'Trening',
  description: null,
  category_id: 'c-1',
  priority_id: 'p-1',
  at: null,
  interval: 'daily',
  start_date: day(0),
  end_date: null,
  active: true,
  last_materialized_date: null,
};

/** Simulated milliseconds until the call settles. */
const elapsedMs = async (call: Promise<unknown>) => {
  let settled = false;
  void call.then(
    () => (settled = true),
    () => (settled = true),
  );
  let elapsed = 0;
  while (!settled && elapsed < LATENCY_MS * 400) {
    await vi.advanceTimersByTimeAsync(1);
    elapsed += 1;
  }
  return elapsed;
};

beforeEach(() => {
  updatedIds = [];
  deletedIds = [];
  removedFiles = [];
  tables = {
    time_recurring: [RULE],
    time_tasks: IDS.map((id, i) => ({
      id,
      user_id: 'u-1',
      recurring_id: 'r-1',
      occurrence_date: day(i),
    })),
    time_task_attachments: [
      { id: 'a-1', user_id: 'u-1', task_id: IDS[0] },
      { id: 'a-2', user_id: 'u-1', task_id: IDS[150] },
    ],
  };
  vi.useFakeTimers();
  return () => vi.useRealTimers();
});

describe('time series latency', () => {
  it('deletes many tasks and their files in the time of one chunk', async () => {
    const call = deleteTimeTasks(db, 'u-1', IDS);

    const ms = await elapsedMs(call);
    await call;

    expect([...deletedIds].sort()).toEqual([...IDS].sort());
    expect(removedFiles).toHaveLength(2);
    // attachments read, files removed, rows deleted
    expect(ms).toBeLessThanOrEqual(LATENCY_MS * 3 + 5);
  });

  it('deletes a whole series in few round trips', async () => {
    const call = deleteTaskSeries(db, 'u-1', 'r-1', day(0), 'all');

    const ms = await elapsedMs(call);
    await call;

    expect([...deletedIds].sort()).toEqual([...IDS].sort());
    // ids + rule read together, chunk work together (3 trips), rule removed
    expect(ms).toBeLessThanOrEqual(LATENCY_MS * 5 + 5);
  });

  it('edits a long series in the time of one chunk', async () => {
    const call = editTaskSeries(
      db,
      'u-1',
      { ruleId: 'r-1', anchor: day(0), taskId: IDS[0] },
      IDS,
      'all',
      {
        title: 'Bieg',
        description: null,
        categoryId: 'c-1',
        priorityId: 'p-1',
        at: null,
      },
    );

    const ms = await elapsedMs(call);
    await call;

    expect([...updatedIds].sort()).toEqual([...IDS].sort());
    // chunks and rule read together, then rule update
    expect(ms).toBeLessThanOrEqual(LATENCY_MS * 2 + 5);
  });
});
