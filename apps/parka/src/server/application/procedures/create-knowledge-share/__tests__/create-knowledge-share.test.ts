// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const OWN = '3f1c2a52-8c6e-4f7e-9b1c-2a3b4c5d6e7f';
const FOREIGN = '5a1c2a52-8c6e-4f7e-9b1c-2a3b4c5d6e70';
const SHARE = '7b1c2a52-8c6e-4f7e-9b1c-2a3b4c5d6e71';

let signedIn = true;
let ownIds: string[] = [];
let existing = 0;
let rpcError: { code: string; message: string } | null = null;
let rpcCalls: Record<string, unknown>[] = [];
let storedExpiry: string | null = null;

const shareRow = {
  id: SHARE,
  slug: 'kurs',
  name: 'Kurs',
  has_password: false,
  expires_at: null,
  max_views: null,
  view_count: 0,
  created_at: '2026-12-10T10:00:00.000Z',
  knowledge_share_items: [
    { catalog_id: OWN, topic_id: null, reel_id: null, knowledge_reels: null },
  ],
};

const table = (name: string) => {
  const filters: Record<string, unknown> = {};
  const chain: Record<string, unknown> = {
    select: (_c: string, options?: { head?: boolean }) => {
      filters.head = options?.head;
      return chain;
    },
    eq: (column: string, value: unknown) => ((filters[column] = value), chain),
    in: (_c: string, values: string[]) => {
      filters.in = values;
      return chain;
    },
    order: () => chain,
    single: async () => ({ data: shareRow, error: null }),
    maybeSingle: async () => ({
      data:
        storedExpiry === 'missing'
          ? null
          : { expires_at: storedExpiry, slug: 'kurs-stary' },
      error: null,
    }),
    then: (resolve: (value: unknown) => unknown) => {
      if (name === 'knowledge_shares' && filters.head)
        return Promise.resolve({
          count: existing,
          data: null,
          error: null,
        }).then(resolve);
      const wanted = (filters.in as string[]) ?? [];
      return Promise.resolve({
        data: wanted.filter((id) => ownIds.includes(id)).map((id) => ({ id })),
        error: null,
      }).then(resolve);
    },
  };
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: {
          user: signedIn
            ? { id: 'u1', email: 'a@b.c', user_metadata: {} }
            : null,
        },
        error: signedIn ? null : { message: 'no session' },
      }),
    },
    from: table,
    rpc: async (_fn: string, args: Record<string, unknown>) => {
      rpcCalls.push(args);
      return rpcError
        ? { data: null, error: rpcError }
        : { data: SHARE, error: null };
    },
  }),
}));

const { createKnowledgeShare } = await import('../../create-knowledge-share');
const { updateKnowledgeShare } = await import('../../update-knowledge-share');
const { listKnowledgeShares } = await import('../../list-knowledge-shares');

const context = {
  request: new Request('http://localhost/api/knowledge/shares/', {
    method: 'POST',
  }),
  cookies: {},
  locals: {},
} as unknown as APIContext;

const create = (body: Record<string, unknown>) =>
  createKnowledgeShare(async () => body, context);
const update = (body: Record<string, unknown>) =>
  updateKnowledgeShare(async () => ({ id: SHARE, ...body }), context);

const valid = (over: Record<string, unknown> = {}) => ({
  name: 'Kurs',
  password: { action: 'clear' },
  catalogIds: [OWN],
  ...over,
});

beforeEach(() => {
  signedIn = true;
  ownIds = [OWN];
  existing = 0;
  rpcError = null;
  rpcCalls = [];
  storedExpiry = null;
});

describe('create a share link', () => {
  it('needs a signed-in owner', async () => {
    signedIn = false;

    expect(await create(valid())).toMatchObject({ code: 401 });
    expect(rpcCalls).toHaveLength(0);
  });

  it('saves through the database function and answers 201 with the link', async () => {
    const result = await create(
      valid({
        slug: 'kurs',
        password: { action: 'set', value: 'long-enough-pass' },
      }),
    );

    expect(result).toMatchObject({
      code: 201,
      data: { id: SHARE, slug: 'kurs', catalogIds: [OWN], hasPassword: false },
    });
    expect(rpcCalls[0]).toMatchObject({
      p_id: null,
      p_slug: 'kurs',
      p_password: 'long-enough-pass',
      p_password_mode: 'set',
      p_catalogs: [OWN],
    });
  });

  it('never hands a password to the database unless one was set', async () => {
    await create(valid());

    expect(rpcCalls[0]).toMatchObject({
      p_password: null,
      p_password_mode: 'clear',
    });
  });

  it('never returns a password or its hash', async () => {
    const result = await create(
      valid({ password: { action: 'set', value: 'long-enough-pass' } }),
    );

    expect(JSON.stringify(result)).not.toMatch(
      /long-enough-pass|password_hash|hash/i,
    );
  });

  it('refuses something that is not the owner’s', async () => {
    const result = await create(valid({ catalogIds: [FOREIGN] }));

    expect(result).toMatchObject({ code: 400 });
    expect(rpcCalls).toHaveLength(0);
  });

  it('refuses a time that has passed', async () => {
    const result = await create(valid({ expiresAt: '2020-01-01T00:00:00Z' }));

    expect(result).toMatchObject({
      code: 400,
      message: 'Expiry must be in the future',
    });
    expect(rpcCalls).toHaveLength(0);
  });

  it('accepts a time and a view limit together', async () => {
    const result = await create(
      valid({ expiresAt: '2999-01-01T00:00:00Z', maxViews: 3 }),
    );

    expect(result).toMatchObject({ code: 201 });
    expect(rpcCalls[0]).toMatchObject({
      p_expires_at: '2999-01-01T00:00:00Z',
      p_max_views: 3,
    });
  });

  it('stops at 30 links', async () => {
    existing = 30;

    expect(await create(valid())).toMatchObject({ code: 400 });
    expect(rpcCalls).toHaveLength(0);
  });

  it('answers 409 when the address is taken', async () => {
    rpcError = {
      code: '23505',
      message:
        'duplicate key value violates unique constraint "knowledge_shares_slug_idx"',
    };

    const result = await create(valid({ slug: 'kurs' }));

    expect(result).toMatchObject({
      code: 409,
      message: 'Address already taken',
    });
    expect(JSON.stringify(result)).not.toContain('knowledge_shares_slug_idx');
  });

  it('hides any other database failure', async () => {
    rpcError = { code: 'XX000', message: 'boom with details' };

    const result = await create(valid());

    expect(result).toMatchObject({ code: 500 });
    expect(JSON.stringify(result)).not.toContain('details');
  });

  it('refuses a malformed body', async () => {
    expect(await create({ name: 'x' })).toMatchObject({ code: 400 });
    expect(await create(valid({ slug: '../etc/passwd' }))).toMatchObject({
      code: 400,
    });
  });
});

describe('update a share link', () => {
  it('answers 404 for a link that is not the owner’s', async () => {
    storedExpiry = 'missing';

    expect(await update(valid())).toMatchObject({ code: 404 });
    expect(rpcCalls).toHaveLength(0);
  });

  it('may keep the password', async () => {
    const result = await update(valid({ password: { action: 'keep' } }));

    expect(result).toMatchObject({ code: 200 });
    expect(rpcCalls[0]).toMatchObject({
      p_id: SHARE,
      p_password: null,
      p_password_mode: 'keep',
    });
  });

  it('lets an already passed time stand when it is unchanged, but not a new one in the past', async () => {
    storedExpiry = '2020-01-01T00:00:00.000Z';

    expect(
      await update(valid({ expiresAt: '2020-01-01T00:00:00.000Z' })),
    ).toMatchObject({ code: 200 });
    expect(
      await update(valid({ expiresAt: '2021-01-01T00:00:00.000Z' })),
    ).toMatchObject({ code: 400 });
  });

  it('keeps the address the link already has when none is sent, but takes a new one when sent', async () => {
    await update(valid());
    await update(valid({ slug: 'kurs-nowy' }));

    expect(rpcCalls[0]).toMatchObject({ p_slug: 'kurs-stary' });
    expect(rpcCalls[1]).toMatchObject({ p_slug: 'kurs-nowy' });
  });

  it('can ask for the view counter to start over', async () => {
    await update(valid({ resetViews: true }));

    expect(rpcCalls[0]).toMatchObject({ p_reset_views: true });
  });

  it('answers 404 when the database says the link vanished meanwhile', async () => {
    rpcError = { code: 'P0002', message: 'share not found' };

    expect(await update(valid())).toMatchObject({ code: 404 });
  });
});

describe('list share links', () => {
  it('needs a signed-in owner', async () => {
    signedIn = false;

    expect(await listKnowledgeShares(async () => ({}), context)).toMatchObject({
      code: 401,
    });
  });
});
