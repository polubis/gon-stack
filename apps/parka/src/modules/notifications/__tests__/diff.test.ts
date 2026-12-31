import { describe, expect, it } from 'vitest';
import { MIXED_CATEGORY_LABEL } from '@/shared/i18n/category-label';
import { diffRows, diffText } from '../domain/diff';
import type {
  ExpenseSnapshot,
  Notification,
  NotificationId,
} from '../domain/models';

const expense = (patch: Partial<ExpenseSnapshot> = {}): ExpenseSnapshot => ({
  merchant: 'Biedronka',
  amount: 45.2,
  date: '2026-10-12T10:00:00.000Z',
  category: 'Spożywcze',
  paymentMethod: 'Karta',
  isBill: false,
  ...patch,
});

const base = {
  id: 'n-1' as NotificationId,
  title: 'T',
  body: 'B',
  createdAt: '2026-10-12T10:00:00.000Z',
  read: false,
};

describe('diff of a notification', () => {
  it('shows every field of a created expense as added', () => {
    const n: Notification = {
      ...base,
      kind: 'expense-created',
      payload: { expense: expense() },
    };

    const rows = diffRows(n);

    expect(
      rows.every((r) => 'before' in r && r.before === null && r.after !== null),
    ).toBe(true);
    expect(rows.map((r) => r.label)).toContain('Sprzedawca');
  });

  it('shows every field of a deleted expense as removed', () => {
    const n: Notification = {
      ...base,
      kind: 'expense-deleted',
      payload: { expense: expense() },
    };

    expect(
      diffRows(n).every(
        (r) => 'after' in r && r.after === null && r.before !== null,
      ),
    ).toBe(true);
  });

  it('lists only the fields an edit changed', () => {
    const n: Notification = {
      ...base,
      kind: 'expense-updated',
      payload: {
        before: expense({ merchant: 'Biedronka' }),
        after: expense({ merchant: 'Lidl' }),
      },
    };

    expect(diffRows(n)).toEqual([
      { label: 'Sprzedawca', before: 'Biedronka', after: 'Lidl' },
    ]);
  });

  it('has nothing to show for a legacy notification', () => {
    expect(diffRows({ ...base, kind: 'other', payload: null })).toEqual([]);
  });

  it('lists the charged days of a recurring expense', () => {
    const n: Notification = {
      ...base,
      kind: 'recurring-accrued',
      payload: {
        rule: {
          name: 'Netflix',
          cost: 49,
          interval: 'monthly',
          category: 'Rozrywka',
          paymentMethod: 'Karta',
        },
        days: ['2026-09-12', '2026-10-12'],
      },
    };

    const days = diffRows(n).find((r) => r.label === 'Naliczone dni');

    expect(days).toHaveProperty('after', 'sob. 12 wrz 2026, pon. 12 paź 2026');
  });

  it('shows spent, limit and threshold of a reached limit', () => {
    const n: Notification = {
      ...base,
      kind: 'limit-reached',
      payload: {
        category: 'Jedzenie',
        month: '2026-10',
        amount: 100,
        spent: 60,
        alertAt: 50,
      },
    };

    const rows = diffRows(n);

    expect(rows.map((r) => r.label)).toEqual(['Wydane', 'Limit', 'Próg']);
    expect(rows.find((r) => r.label === 'Próg')).toHaveProperty('after', '50%');
  });

  it('has no change rows for the unfinished tasks summary', () => {
    const n: Notification = {
      ...base,
      kind: 'time-day-unfinished',
      payload: {
        day: '2026-10-20',
        tasks: [
          { title: 'Raport', at: '09:00' },
          { title: 'Zakupy', at: null },
        ],
      },
    };

    expect(diffRows(n)).toEqual([]);
  });
});

describe('diff of a category notification', () => {
  const category = (patch: { name?: string; color?: string } = {}) => ({
    name: 'Kawa',
    icon: 'coffee',
    color: '#aabbcc',
    ...patch,
  });

  it('lists only the fields an edited category changed', () => {
    const n: Notification = {
      ...base,
      kind: 'category-updated',
      payload: {
        before: category(),
        after: category({ name: 'Herbata', color: '#112233' }),
      },
    };

    expect(diffRows(n)).toEqual([
      { label: 'Nazwa', before: 'Kawa', after: 'Herbata' },
      {
        label: 'Wygląd',
        look: {
          before: { icon: 'coffee', color: '#aabbcc' },
          after: { icon: 'coffee', color: '#112233' },
        },
      },
    ]);
  });

  it('shows only the name when an edit just renamed a category', () => {
    const n: Notification = {
      ...base,
      kind: 'category-updated',
      payload: { before: category(), after: category({ name: 'Herbata' }) },
    };

    expect(diffRows(n)).toEqual([
      { label: 'Nazwa', before: 'Kawa', after: 'Herbata' },
    ]);
  });

  it('shows the look of a deleted category without repeating its name', () => {
    const n: Notification = {
      ...base,
      kind: 'category-deleted',
      payload: { category: category() },
    };

    expect(diffRows(n)).toEqual([
      {
        label: 'Wygląd',
        look: { before: { icon: 'coffee', color: '#aabbcc' }, after: null },
      },
    ]);
  });
});

describe('diff of expense details', () => {
  const created = (patch: Partial<ExpenseSnapshot>): Notification => ({
    ...base,
    kind: 'expense-created',
    payload: { expense: expense(patch) },
  });
  const valueOf = (n: Notification, label: string) => {
    const row = diffRows(n).find((r) => r.label === label);
    return row && 'after' in row ? row.after : undefined;
  };

  it('shows a dash when the payment method was left empty', () => {
    expect(valueOf(created({ paymentMethod: '' }), 'Płatność')).toBe('—');
  });

  it('labels an expense without a single category as mixed', () => {
    expect(valueOf(created({ category: null }), 'Kategoria')).toBe(
      MIXED_CATEGORY_LABEL,
    );
  });

  it('tells whether the expense is a bill', () => {
    expect(valueOf(created({ isBill: true }), 'Rachunek')).toBe('Tak');
    expect(valueOf(created({ isBill: false }), 'Rachunek')).toBe('Nie');
  });

  it('has no rows when an edit changed nothing', () => {
    const n: Notification = {
      ...base,
      kind: 'expense-updated',
      payload: { before: expense(), after: expense() },
    };

    expect(diffRows(n)).toEqual([]);
  });

  it.each([
    ['weekly', 'Co tydzień'],
    ['monthly', 'Co miesiąc'],
    ['yearly', 'Co rok'],
  ] as const)('names a %s recurring cycle in Polish', (interval, label) => {
    const n: Notification = {
      ...base,
      kind: 'recurring-accrued',
      payload: {
        rule: {
          name: 'Netflix',
          cost: 49,
          interval,
          category: null,
          paymentMethod: '',
        },
        days: ['2026-10-12'],
      },
    };

    expect(diffRows(n).find((r) => r.label === 'Cykl')).toHaveProperty(
      'after',
      label,
    );
  });
});

describe('inline text diff', () => {
  it('marks the replaced word and keeps the rest', () => {
    expect(diffText('Kawa u Ani', 'Kawa u Basi')).toEqual([
      { kind: 'same', text: 'Kawa u ' },
      { kind: 'removed', text: 'Ani' },
      { kind: 'added', text: 'Basi' },
    ]);
  });

  it('keeps the original spacing between words', () => {
    expect(diffText('a  b', 'a  c')).toEqual([
      { kind: 'same', text: 'a  ' },
      { kind: 'removed', text: 'b' },
      { kind: 'added', text: 'c' },
    ]);
  });

  it('treats an empty before as everything added', () => {
    expect(diffText('', 'nowy tekst')).toEqual([
      { kind: 'added', text: 'nowy tekst' },
    ]);
  });

  it('returns one unchanged segment for equal text', () => {
    expect(diffText('abc', 'abc')).toEqual([{ kind: 'same', text: 'abc' }]);
  });
});
