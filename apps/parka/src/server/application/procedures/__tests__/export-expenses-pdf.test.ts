// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pdfText } from '../../shared/__tests__/pdf-text';

const ME = 'u-1';

type Row = Record<string, unknown>;

let tables: Record<string, Row[]> = {};
let failure: { code: string; message: string } | null = null;
let signedIn = true;
let owners: unknown[] = [];

/** Answers like PostgREST: never more than 1000 rows at once. */
const query = (table: string) => {
  const chain = {
    select: () => chain,
    order: () => chain,
    eq: (column: string, value: unknown) => {
      if (column === 'user_id') owners.push(value);
      return chain;
    },
    range: (from: number, to: number) =>
      Promise.resolve(
        failure
          ? { data: null, error: failure }
          : {
              data: (tables[table] ?? []).slice(
                from,
                Math.min(to + 1, from + 1000),
              ),
              error: null,
            },
      ),
  };
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: signedIn
            ? { id: ME, email: 'anna@parka.test', user_metadata: {} }
            : null,
        },
        error: null,
      }),
    },
    from: query,
  }),
}));

const { exportExpensesPdf } = await import('../export-expenses-pdf');

const run = (input: unknown = { tz: 'Europe/Warsaw' }) =>
  exportExpensesPdf(async () => input, {
    request: new Request('http://localhost/api/data-export/pdf/'),
    cookies: {},
  } as unknown as APIContext);

const expenses = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    date: '2025-04-02T12:00:00.000Z',
    merchant: `Sklep ${i}`,
    category_id: 'c-1',
    amount: '0.10',
    payment_method: 'Karta',
  }));

const textOf = async (result: Awaited<ReturnType<typeof run>>) => {
  if (result.code !== 200) throw new Error(result.message);
  return pdfText(result.file.body);
};

beforeEach(() => {
  tables = { categories: [{ id: 'c-1', name: 'category.groceries' }] };
  tables.expenses = expenses(3);
  failure = null;
  signedIn = true;
  owners = [];
});

describe('PDF export of expenses', () => {
  it('holds every expense of the signed-in user and the exact sum', async () => {
    tables.expenses = expenses(1200);

    const text = await textOf(await run());

    expect(text).toContain('Liczba wydatków: 1200');
    expect(text).toContain('Suma: 120.00 zł');
    expect(text).toContain('Sklep 1199');
    expect(text).toContain('Spożywcze');
    expect(new Set(owners)).toEqual(new Set([ME]));
  });

  it('works without any expense', async () => {
    tables.expenses = [];

    expect(await textOf(await run())).toContain('Liczba wydatków: 0');
  });

  it('refuses more expenses than one file holds', async () => {
    tables.expenses = expenses(5001);

    expect(await run()).toMatchObject({ code: 400 });
  });

  it('asks to sign in first', async () => {
    signedIn = false;

    expect(await run()).toMatchObject({ code: 401 });
  });

  it.each([[{}], [{ tz: 'Mars/Base' }], [{ tz: 1 }]])(
    'rejects the input %j',
    async (input) => {
      expect(await run(input)).toMatchObject({ code: 400 });
    },
  );

  it('hides database details', async () => {
    failure = { code: '42P01', message: 'relation "expenses" does not exist' };

    expect(await run()).toEqual({
      code: 500,
      type: 'internal-server',
      message: 'Internal Server Error',
    });
  });
});
