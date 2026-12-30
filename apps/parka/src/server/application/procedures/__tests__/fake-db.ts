import type { APIContext } from 'astro';

/**
 * Stateful in-memory stand-in for the Supabase client of one signed-in user.
 * Tests seed rows, call a procedure, then read the answer and the stored rows.
 * It has no RLS: row level security is covered by the database tests.
 */

export type Row = Record<string, unknown>;

type DbError = { code: string; message: string };
type Result = { data: unknown; error: DbError | null; count: number | null };

export const ME = 'u-1';
export const OTHER = 'u-2';

export const db = {
  tables: {} as Record<string, Row[]>,
  signedIn: true,
  failures: {} as Record<string, string>,
  rpcs: {} as Record<string, (args: Row) => DbError | null>,
  /** Stands for column defaults and insert triggers of a table. */
  onInsert: {} as Record<string, (row: Row) => Row>,
  /** Runs once after the next read of a table: another request winning a race. */
  afterRead: {} as Record<string, () => void>,
  reset() {
    this.afterRead = {};
    this.onInsert = {};
    this.tables = {};
    this.signedIn = true;
    this.failures = {};
    this.rpcs = {};
  },
  seed(table: string, ...rows: Row[]) {
    (this.tables[table] ??= []).push(...rows.map((row) => ({ ...row })));
  },
  rows(table: string) {
    return this.tables[table] ?? [];
  },
  /** Every later query of `table` answers with this Postgres error code. */
  fail(table: string, code: string) {
    this.failures[table] = code;
  },
};

type Filter = (row: Row) => boolean;

const compare = (a: unknown, b: unknown) =>
  a === b ? 0 : (a as string | number) < (b as string | number) ? -1 : 1;

/**
 * The two `or` shapes the procedures use: keyset paging
 * `a.lt."x",and(a.eq."x",b.lt."y")` and "unset or older" `a.is.null,a.lt.x`.
 */
const either = (expression: string): Filter => {
  const unset = /^(\w+)\.is\.null,\1\.lt\.(.*)$/.exec(expression);
  if (unset) {
    const [, column, limit] = unset;
    return (row) =>
      (row[column!] ?? null) === null || compare(row[column!], limit) < 0;
  }
  const paged =
    /^(\w+)\.lt\."(.*)",and\(\1\.eq\."\2",(\w+)\.lt\."(.*)"\)$/.exec(
      expression,
    );
  if (!paged) throw new Error(`fake db: unsupported or(${expression})`);
  const [, first, at, second, id] = paged;
  return (row) =>
    compare(row[first!], at) < 0 ||
    (row[first!] === at && compare(row[second!], id) < 0);
};

const query = (table: string) => {
  let action: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
  let payload: Row[] = [];
  let conflict: string[] = ['id'];
  let ignoreDuplicates = false;
  let head = false;
  let take = Infinity;
  const filters: Filter[] = [];
  const sorts: { column: string; ascending: boolean }[] = [];

  const where = (filter: Filter) => {
    filters.push(filter);
    return chain;
  };

  const apply = (): Result => {
    const code = db.failures[table];
    if (code)
      return { data: null, error: { code, message: code }, count: null };

    const stored = (db.tables[table] ??= []);
    const matching = () =>
      stored.filter((row) => filters.every((filter) => filter(row)));
    let rows: Row[];

    if (action === 'insert' || action === 'upsert') {
      rows = [];
      for (const next of payload) {
        const existing = stored.find((row) =>
          conflict.every((column) => row[column] === next[column]),
        );
        if (!existing) {
          const row = db.onInsert[table]?.({ ...next }) ?? { ...next };
          stored.push(row);
          rows.push(row);
        } else if (action === 'insert') {
          return {
            data: null,
            error: { code: '23505', message: 'duplicate key' },
            count: null,
          };
        } else if (!ignoreDuplicates) {
          Object.assign(existing, next);
          rows.push(existing);
        }
      }
    } else if (action === 'update') {
      rows = matching();
      rows.forEach((row) => Object.assign(row, payload[0]));
    } else if (action === 'delete') {
      rows = matching();
      db.tables[table] = stored.filter((row) => !rows.includes(row));
    } else {
      rows = matching();
    }

    const race = action === 'select' ? db.afterRead[table] : undefined;
    delete db.afterRead[table];

    const sorted = [...rows].sort((a, b) => {
      for (const { column, ascending } of sorts) {
        const order = compare(a[column], b[column]);
        if (order !== 0) return ascending ? order : -order;
      }
      return 0;
    });

    const data = head ? null : sorted.slice(0, take).map((row) => ({ ...row }));
    race?.();

    return { data, error: null, count: rows.length };
  };

  const one = (required: boolean): Result => {
    const result = apply();
    if (result.error) return result;
    const [row] = result.data as Row[];
    if (!row && required)
      return {
        data: null,
        error: { code: 'PGRST116', message: 'no rows' },
        count: null,
      };
    return { ...result, data: row ?? null };
  };

  const write = (
    next: typeof action,
    rows: Row | Row[],
    options?: { onConflict?: string; ignoreDuplicates?: boolean },
  ) => {
    action = next;
    payload = Array.isArray(rows) ? rows : [rows];
    conflict = options?.onConflict?.split(',') ?? conflict;
    ignoreDuplicates = options?.ignoreDuplicates ?? false;
    return chain;
  };

  const chain = {
    select: (_columns?: string, options?: { head?: boolean }) => {
      head = options?.head ?? false;
      return chain;
    },
    insert: (rows: Row | Row[]) => write('insert', rows),
    upsert: (
      rows: Row | Row[],
      options?: { onConflict?: string; ignoreDuplicates?: boolean },
    ) => write('upsert', rows, options),
    update: (row: Row) => write('update', row),
    delete: () => {
      action = 'delete';
      return chain;
    },
    eq: (column: string, value: unknown) =>
      where((row) => row[column] === value),
    is: (column: string, value: null) =>
      where((row) => (row[column] ?? null) === value),
    in: (column: string, values: unknown[]) =>
      where((row) => values.includes(row[column])),
    not: (column: string, operator: 'is' | 'in', value: string | null) => {
      if (operator === 'is')
        return where((row) => (row[column] ?? null) !== value);
      const list = value!.slice(1, -1).split(',');
      return where((row) => !list.includes(row[column] as string));
    },
    or: (expression: string) => where(either(expression)),
    gte: (column: string, value: string) =>
      where((row) => compare(row[column], value) >= 0),
    lte: (column: string, value: string) =>
      where((row) => compare(row[column], value) <= 0),
    lt: (column: string, value: string) =>
      where((row) => compare(row[column], value) < 0),
    order: (column: string, options?: { ascending?: boolean }) => {
      sorts.push({ column, ascending: options?.ascending ?? true });
      return chain;
    },
    limit: (count: number) => {
      take = count;
      return chain;
    },
    maybeSingle: async () => one(false),
    single: async () => one(true),
    then: <T>(resolve: (value: Result) => T) =>
      Promise.resolve(apply()).then(resolve),
  };
  return chain;
};

/** Module replacement for `supabaseServer`, used from `vi.mock`. */
export const supabaseServerMock = {
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: db.signedIn
            ? { id: ME, email: 'anna@parka.test', user_metadata: {} }
            : null,
        },
        error: null,
      }),
    },
    from: query,
    rpc: async (name: string, args: Row) => ({
      data: null,
      error: db.rpcs[name]?.(args) ?? null,
    }),
  }),
};

export const apiContext = (): APIContext =>
  ({
    request: new Request('http://localhost/api/'),
    cookies: {},
    locals: { cfContext: { waitUntil: () => {} } },
  }) as unknown as APIContext;

/** Calls a procedure the way its endpoint does. */
export const call = <T = { code: number; message?: string }>(
  procedure: (
    read: () => Promise<unknown>,
    context: APIContext,
  ) => Promise<unknown>,
  input: unknown = {},
  context: APIContext = apiContext(),
) => procedure(async () => input, context) as Promise<T>;
