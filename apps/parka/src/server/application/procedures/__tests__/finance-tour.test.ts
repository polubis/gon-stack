// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, ME } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { getFinanceTour } = await import('../get-finance-tour');
const { finishFinanceTour } = await import('../finish-finance-tour');

type Tour = {
  data: { outcome: string | null; expiresAt: string | null };
};

const tour = () => call<Tour>(getFinanceTour);

beforeEach(() => db.reset());

describe('finance tour', () => {
  it('opens for a user who never finished it', async () => {
    expect((await tour()).data).toEqual({ outcome: null, expiresAt: null });
  });

  it('remembers how it ended', async () => {
    const response = await call(finishFinanceTour, { outcome: 'skipped' });

    expect(response).toEqual({ code: 200, ok: true });
    expect((await tour()).data).toMatchObject({
      outcome: 'skipped',
      expiresAt: expect.any(String),
    });
  });

  it('keeps one record when finished again', async () => {
    await call(finishFinanceTour, { outcome: 'skipped' });
    await call(finishFinanceTour, { outcome: 'completed' });

    expect((await tour()).data.outcome).toBe('completed');
    expect(db.rows('finance_tours')).toHaveLength(1);
  });

  it('opens again once the record expired', async () => {
    db.seed('finance_tours', {
      user_id: ME,
      outcome: 'completed',
      expires_at: '2020-01-01T00:00:00.000Z',
    });

    expect((await tour()).data).toEqual({ outcome: null, expiresAt: null });
  });

  it('refuses an unknown ending', async () => {
    expect(await call(finishFinanceTour, { outcome: 'maybe' })).toMatchObject({
      code: 400,
    });
    expect(db.rows('finance_tours')).toEqual([]);
  });
});
