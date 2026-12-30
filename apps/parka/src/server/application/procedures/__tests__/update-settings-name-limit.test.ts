// @vitest-environment node
import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let storedName = '';
let writes: unknown[] = [];

const query = (table: string) => {
  let single = false;
  const chain: Record<string, unknown> = {
    select: () => chain,
    delete: () => chain,
    eq: () => chain,
    not: () => chain,
    maybeSingle: () => ((single = true), chain),
    upsert: (row: unknown) => {
      if (table === 'profiles') writes.push(row);
      return chain;
    },
    then: (resolve: (value: unknown) => unknown) =>
      resolve({ data: single ? { name: storedName } : [], error: null }),
  };
  return chain;
};

vi.mock('@/shared/data-sources/supabase-server', () => ({
  supabaseServer: () => ({
    auth: {
      getUser: async () => ({
        data: { user: { id: 'u-1', email: 'anna@parka.test' } },
        error: null,
      }),
    },
    from: query,
  }),
}));

const { updateSettings } = await import('../update-settings');

const save = (name: string) =>
  updateSettings(
    async () => ({
      profile: { name },
      notifications: {
        push: true,
        email: false,
        limitWarnings: true,
        receiptConfirmations: true,
        limitAlerts: true,
      },
      devices: [],
    }),
    {
      request: new Request('http://localhost/api/'),
      cookies: {},
    } as unknown as APIContext,
  );

beforeEach(() => {
  storedName = 'Anna';
  writes = [];
});

describe('profile name limit', () => {
  it('saves a name of 100 characters', async () => {
    expect(await save('a'.repeat(100))).toMatchObject({ code: 200 });
  });

  it('refuses a new name of 101 characters and writes nothing', async () => {
    expect(await save('a'.repeat(101))).toMatchObject({ code: 400 });
    expect(writes).toEqual([]);
  });

  it('keeps saving the settings of an account whose name is already longer', async () => {
    storedName = 'a'.repeat(150);

    expect(await save(storedName)).toMatchObject({ code: 200 });
  });
});
