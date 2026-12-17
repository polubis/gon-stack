import { describe, expect, it } from 'vitest';
import { toNotification, toPage } from '../integration/mappers';

describe('notifications mapper', () => {
  it('keeps a typed notification with its payload and read state', () => {
    const n = toNotification({
      id: 'n-1',
      kind: 'category-created',
      title: 'Dodano kategorię',
      body: 'Kawa',
      createdAt: '2026-10-12T10:00:00.000Z',
      read: false,
      payload: { category: { name: 'Kawa', icon: 'coffee', color: '#fff' } },
    });

    expect([n.id, n.kind, n.read, n.payload]).toEqual([
      'n-1',
      'category-created',
      false,
      { category: { name: 'Kawa', icon: 'coffee', color: '#fff' } },
    ]);
  });

  it('keeps a legacy notification without payload', () => {
    const n = toNotification({
      id: 'n-2',
      kind: 'other',
      title: 'Stare',
      body: '',
      createdAt: '2026-10-12T10:00:00.000Z',
      read: true,
      payload: null,
    });

    expect([n.kind, n.payload, n.read]).toEqual(['other', null, true]);
  });

  it('keeps the unfinished tasks payload for the day summary', () => {
    const n = toNotification({
      id: 'n-3',
      kind: 'time-day-unfinished',
      title: 'Dzień się kończy',
      body: '',
      createdAt: '2026-10-12T10:00:00.000Z',
      read: false,
      payload: {
        day: '2026-10-12',
        tasks: [{ title: 'Raport', at: '09:00' }],
        totalOpen: 2,
      },
    });

    expect(n.payload).toEqual({
      day: '2026-10-12',
      tasks: [{ title: 'Raport', at: '09:00' }],
      totalOpen: 2,
    });
  });
});

describe('notifications page mapper', () => {
  const dto = (id: string) => ({
    id,
    kind: 'other' as const,
    title: 'Info',
    body: '',
    createdAt: '2026-10-12T10:00:00.000Z',
    read: false,
    payload: null,
  });

  it('keeps the order, cursor and unread total of a page', () => {
    const page = toPage({
      code: 200,
      data: [dto('n-2'), dto('n-1')],
      nextCursor: 'c-3',
      unread: 9,
    });

    expect([page.items.map((n) => n.id), page.nextCursor, page.unread]).toEqual(
      [['n-2', 'n-1'], 'c-3', 9],
    );
  });

  it('maps the last page without a cursor', () => {
    const page = toPage({ code: 200, data: [], nextCursor: null, unread: 0 });

    expect([page.items, page.nextCursor]).toEqual([[], null]);
  });
});
