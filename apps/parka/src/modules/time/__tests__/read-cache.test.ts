import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIME_TTL } from '../configuration/constraints';
import type { Category, TaskId } from '../domain/models';
import { fetchHistory } from '../integration/history';
import { fetchMoves } from '../integration/moves';
import {
  fetchTime,
  postCategory,
  refreshTime,
  resetTimeReads,
} from '../integration/repository';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

const UNTIL = '2026-10-31';
const timeReads = () =>
  backend.reads().filter((call) => new URL(call.url).pathname === '/api/time/');

beforeEach(() => {
  resetTimeReads();
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

describe('time reads cache', () => {
  it('reads the tasks once for the same range', async () => {
    backend.seed([task({ id: 't-1' })]);

    await fetchTime(UNTIL);
    const again = await fetchTime(UNTIL);

    expect(again.tasks).toHaveLength(1);
    expect(timeReads()).toHaveLength(1);
  });

  it('reads again for another range', async () => {
    await fetchTime(UNTIL);
    await fetchTime('2026-11-30');

    expect(timeReads()).toHaveLength(2);
  });

  it('reads again when the tasks outlive their ttl', async () => {
    await fetchTime(UNTIL);

    vi.advanceTimersByTime(TIME_TTL.tasks);
    await fetchTime(UNTIL);

    expect(timeReads()).toHaveLength(2);
  });

  it('shows a fresh read after a write', async () => {
    await fetchTime(UNTIL);

    await postCategory({
      id: 'c-new',
      name: 'Nowa',
      icon: 'sparkles',
      color: '#111111',
    } as Category);
    const data = await fetchTime(UNTIL);

    expect(data.categories.map((c) => c.name)).toContain('Nowa');
    expect(timeReads()).toHaveLength(2);
  });

  it('keeps a failed read out of the cache', async () => {
    backend.state.failReads = true;
    await expect(fetchTime(UNTIL)).rejects.toThrow('Database unavailable');

    backend.state.failReads = false;
    await fetchTime(UNTIL);

    expect(timeReads()).toHaveLength(2);
  });

  it('overwrites the tasks after an outside change', async () => {
    backend.seed([task({ id: 't-1' })]);
    await fetchTime(UNTIL);

    backend.seed([task({ id: 't-1' }), task({ id: 't-2' })]);
    const refreshed = await refreshTime(UNTIL);
    const next = await fetchTime(UNTIL);

    expect(refreshed.tasks).toHaveLength(2);
    expect(next.tasks).toHaveLength(2);
    expect(timeReads()).toHaveLength(2);
  });

  it('drops the other ranges after an outside change', async () => {
    await fetchTime('2026-11-30');
    await refreshTime(UNTIL);

    await fetchTime('2026-11-30');

    expect(timeReads()).toHaveLength(3);
  });

  it('forgets everything on reset', async () => {
    await fetchTime(UNTIL);

    resetTimeReads();
    await fetchTime(UNTIL);

    expect(timeReads()).toHaveLength(2);
  });
});

describe('moves cache', () => {
  it('serves the same range without asking again, until a write', async () => {
    await fetchMoves('2026-10-01', UNTIL);
    backend.state.moves = [{ taskId: 't-1', at: '2026-10-02T10:00:00.000Z' }];

    expect(await fetchMoves('2026-10-01', UNTIL)).toEqual([]);

    await postCategory({
      id: 'c-new',
      name: 'Nowa',
      icon: 'sparkles',
      color: '#111111',
    } as Category);

    expect(await fetchMoves('2026-10-01', UNTIL)).toHaveLength(1);
  });
});

describe('history cache', () => {
  const id = 't-1' as TaskId;

  it('asks every time while the server answers', async () => {
    backend.state.history = { 't-1': [] };
    await fetchHistory(id);
    backend.state.history = { 't-1': [{ id: 'h-1' }] };

    expect(await fetchHistory(id)).toHaveLength(1);
  });

  it('shows the last history when the server is down', async () => {
    backend.state.history = { 't-1': [{ id: 'h-1' }] };
    await fetchHistory(id);

    backend.state.failHistoryReads = true;

    expect(await fetchHistory(id)).toHaveLength(1);
  });

  it('fails when the server is down and nothing was kept', async () => {
    backend.state.failHistoryReads = true;

    await expect(fetchHistory(id)).rejects.toThrow('Database unavailable');
  });
});
