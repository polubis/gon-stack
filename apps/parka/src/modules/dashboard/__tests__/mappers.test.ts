import { describe, expect, it } from 'vitest';
import type { Day } from '../domain/models';
import {
  toFinance,
  toKnowledge,
  toNotifications,
  toTime,
} from '../integration/mappers';

type FinanceDto = Parameters<typeof toFinance>[0];
type TimeDto = Parameters<typeof toTime>[0];
type KnowledgeDto = Parameters<typeof toKnowledge>[0];
type NotificationsDto = Parameters<typeof toNotifications>[0];

const TODAY = '2026-10-10' as Day;

const financeDto = (amounts: number[]): FinanceDto =>
  ({
    userName: 'Ada',
    total: 100,
    change: 5,
    transactions: 3,
    dailyAverage: 10,
    monthlyLimit: null,
    categories: amounts.map((amount, i) => ({
      name: `Cat ${i}`,
      color: `#00${i}`,
      amount,
      pct: amount,
    })),
  }) as unknown as FinanceDto;

type TaskInput = {
  id: string;
  day: string;
  at?: string | null;
  done?: boolean;
  categoryId?: string;
};

const timeDto = (tasks: TaskInput[], backlog = 0): TimeDto =>
  ({
    categories: [{ id: 'c-1', color: '#f00' }],
    tasks: tasks.map((t) => ({
      title: `Task ${t.id}`,
      at: null,
      done: false,
      categoryId: 'c-1',
      ...t,
    })),
    backlog: Array.from({ length: backlog }, (_, i) => ({ id: `b-${i}` })),
  }) as unknown as TimeDto;

const topic = (
  id: string,
  studyDay: string | null,
  doneCount: number,
  reelCount = 4,
) => ({ id, title: `Topic ${id}`, studyDay, doneCount, reelCount });

const knowledgeDto = (topics: ReturnType<typeof topic>[]): KnowledgeDto =>
  ({
    summary: {
      topics: 9,
      doneTopics: 2,
      startedTopics: 3,
      reels: 40,
      doneReels: 11,
    },
    topics,
  }) as unknown as KnowledgeDto;

const notificationsDto = (count: number, unread = 0): NotificationsDto =>
  ({
    unread,
    data: Array.from({ length: count }, (_, i) => ({
      id: `n-${i}`,
      title: `Title ${i}`,
      body: 'Body',
      createdAt: '2026-10-10T08:00:00.000Z',
      read: i % 2 === 0,
    })),
  }) as unknown as NotificationsDto;

describe('dashboard finance mapper', () => {
  it('keeps the month summary as it came', () => {
    expect(toFinance(financeDto([]))).toMatchObject({
      userName: 'Ada',
      total: 100,
      change: 5,
      transactions: 3,
      dailyAverage: 10,
      monthlyLimit: null,
    });
  });

  it('lists categories by amount, biggest first', () => {
    const names = toFinance(financeDto([10, 50, 30])).topCategories.map(
      (c) => c.name,
    );

    expect(names).toEqual(['Cat 1', 'Cat 2', 'Cat 0']);
  });

  it('keeps only the few biggest categories', () => {
    const top = toFinance(financeDto([1, 2, 3, 4, 5, 6, 7, 8])).topCategories;

    expect(top.length).toBeLessThan(8);
    expect(top[0]?.amount).toBe(8);
  });

  it('does not reorder the categories it was given', () => {
    const dto = financeDto([10, 50]);

    toFinance(dto);

    expect(dto.categories.map((c) => c.amount)).toEqual([10, 50]);
  });
});

describe('dashboard time mapper', () => {
  it('counts the tasks of today and the ones done', () => {
    const time = toTime(
      timeDto([
        { id: 't-1', day: TODAY, done: true },
        { id: 't-2', day: TODAY },
        { id: 't-3', day: '2026-10-11' },
      ]),
      TODAY,
    );

    expect(time).toMatchObject({ todayTotal: 2, todayDone: 1 });
  });

  it('lists open tasks of today with the whole-day ones first, then by hour', () => {
    const time = toTime(
      timeDto([
        { id: 'late', day: TODAY, at: '18:00' },
        { id: 'all-day', day: TODAY, at: null },
        { id: 'early', day: TODAY, at: '07:30' },
        { id: 'finished', day: TODAY, at: '06:00', done: true },
      ]),
      TODAY,
    );

    expect(time.todayOpen.map((t) => t.id)).toEqual([
      'all-day',
      'early',
      'late',
    ]);
  });

  it('colours a task with its category and leaves an unknown one blank', () => {
    const [known, unknown] = toTime(
      timeDto([
        { id: 'a', day: TODAY, at: '08:00' },
        { id: 'b', day: TODAY, at: '09:00', categoryId: 'gone' },
      ]),
      TODAY,
    ).todayOpen;

    expect([known?.color, unknown?.color]).toEqual(['#f00', '']);
  });

  it('counts overdue as open tasks of earlier days only', () => {
    const time = toTime(
      timeDto([
        { id: 'old-open', day: '2026-10-08' },
        { id: 'old-done', day: '2026-10-08', done: true },
        { id: 'today-open', day: TODAY },
      ]),
      TODAY,
    );

    expect(time.overdue).toBe(1);
  });

  it('counts the backlog', () => {
    expect(toTime(timeDto([], 3), TODAY).backlog).toBe(3);
  });

  it('shows a week from today with the load of every day', () => {
    const { week } = toTime(
      timeDto([
        { id: 'a', day: TODAY, done: true },
        { id: 'b', day: TODAY },
        { id: 'c', day: '2026-10-12' },
      ]),
      TODAY,
    );

    expect(week[0]).toEqual({ day: TODAY, total: 2, done: 1 });
    expect(week[2]).toEqual({ day: '2026-10-12', total: 1, done: 0 });
    expect(week.map((d) => d.day)).toEqual([...week.map((d) => d.day)].sort());
  });
});

describe('dashboard knowledge mapper', () => {
  it('keeps the learning summary as it came', () => {
    expect(toKnowledge(knowledgeDto([]), TODAY)).toMatchObject({
      topics: 9,
      doneTopics: 2,
      startedTopics: 3,
      reels: 40,
      doneReels: 11,
    });
  });

  it('focuses on planned and started topics only', () => {
    const { focus } = toKnowledge(
      knowledgeDto([
        topic('planned', '2026-10-12', 0),
        topic('started', null, 1),
        topic('idle', null, 0),
        topic('past-idle', '2026-10-01', 0),
      ]),
      TODAY,
    );

    expect(focus.map((t) => t.id).sort()).toEqual(['planned', 'started']);
  });

  it('leaves out finished topics', () => {
    const { focus } = toKnowledge(
      knowledgeDto([topic('finished', '2026-10-12', 4, 4)]),
      TODAY,
    );

    expect(focus).toEqual([]);
  });

  it('puts the soonest planned topic first and the unplanned started last', () => {
    const { focus } = toKnowledge(
      knowledgeDto([
        topic('started', null, 2),
        topic('later', '2026-10-20', 0),
        topic('sooner', '2026-10-11', 0),
      ]),
      TODAY,
    );

    expect(focus.map((t) => t.id)).toEqual(['sooner', 'later', 'started']);
  });

  it('puts the furthest on the same day first', () => {
    const { focus } = toKnowledge(
      knowledgeDto([
        topic('little', '2026-10-11', 1),
        topic('almost', '2026-10-11', 3),
      ]),
      TODAY,
    );

    expect(focus.map((t) => t.id)).toEqual(['almost', 'little']);
  });
});

describe('dashboard notifications mapper', () => {
  it('shows how many are unread', () => {
    expect(toNotifications(notificationsDto(2, 7)).unread).toBe(7);
  });

  it('keeps the fields of a notification', () => {
    expect(toNotifications(notificationsDto(1)).recent[0]).toEqual({
      id: 'n-0',
      title: 'Title 0',
      body: 'Body',
      createdAt: '2026-10-10T08:00:00.000Z',
      read: true,
    });
  });

  it('shows only the few most recent ones', () => {
    const { recent } = toNotifications(notificationsDto(30));

    expect(recent.length).toBeLessThan(30);
    expect(recent[0]?.id).toBe('n-0');
  });
});
