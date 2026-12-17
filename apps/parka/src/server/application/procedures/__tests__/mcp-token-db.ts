import type { APIContext } from 'astro';

type Result = {
  data: unknown;
  error: { code: string } | null;
  count?: number | null;
};

export const ME = 'u-1';
export const TOKEN_ID = '0b9a4a52-1111-4111-8111-111111111111';

export const ROW = {
  id: TOKEN_ID,
  name: 'Claude Desktop',
  token_hint: 'Zq8x',
  token_tail: 'Yb6k',
  ttl_days: 30,
  expires_at: '2099-01-01T00:00:00.000Z',
  revoked_at: null as string | null,
  rotated_at: null as string | null,
  last_used_at: null as string | null,
  created_at: '2026-10-24T10:00:00.000Z',
};

type Call = {
  op: string;
  payload?: unknown;
  eq: [string, unknown][];
  is: [string, unknown][];
};

/** Fake `mcp_tokens` table: a result per operation, every query recorded. */
export const fakeDb = {
  results: {} as Record<string, Result>,
  calls: [] as Call[],
  signedIn: true,
  reset() {
    this.results = {};
    this.calls = [];
    this.signedIn = true;
  },
  /** Queries of one operation, e.g. `on('update')`. */
  on(op: string) {
    return this.calls.filter((call) => call.op === op);
  },
};

export const ok = (data: unknown, count: number | null = null): Result => ({
  data,
  error: null,
  count,
});

const query = () => {
  const call: Call = { op: 'select', eq: [], is: [] };
  fakeDb.calls.push(call);
  const done = () => Promise.resolve(fakeDb.results[call.op] ?? ok(null));
  const chain: Record<string, unknown> = {
    select: () => chain,
    insert: (row: unknown) => {
      call.op = 'insert';
      call.payload = row;
      return chain;
    },
    update: (row: unknown) => {
      call.op = 'update';
      call.payload = row;
      return chain;
    },
    delete: () => {
      call.op = 'delete';
      return chain;
    },
    eq: (column: string, value: unknown) => {
      call.eq.push([column, value]);
      return chain;
    },
    is: (column: string, value: unknown) => {
      call.is.push([column, value]);
      return chain;
    },
    order: () => chain,
    maybeSingle: done,
    single: done,
    then: (resolve: (value: Result) => unknown) => done().then(resolve),
  };
  return chain;
};

/** Module replacement for `supabaseServer`, used from `vi.mock`. */
export const supabaseServerMock = {
  supabaseServer: () => ({
    auth: {
      getUser: async () =>
        fakeDb.signedIn
          ? {
              data: {
                user: { id: ME, email: 'anna@parka.test', user_metadata: {} },
              },
              error: null,
            }
          : { data: { user: null }, error: null },
    },
    from: query,
  }),
};

const context = {
  request: new Request('http://localhost/api/'),
  cookies: {},
} as unknown as APIContext;

export const run = (
  procedure: (
    read: () => Promise<unknown>,
    context: APIContext,
  ) => Promise<unknown>,
  input: unknown,
) => procedure(async () => input, context);
