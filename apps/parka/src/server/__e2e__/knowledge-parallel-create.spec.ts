import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * Agents write courses in parallel: every call must succeed, topics of one
 * catalog must take distinct positions and a new tag must be stored once.
 * Against the real Supabase backend, where the race lives.
 */

// A retry would hide the very race this spec is about.
test.describe.configure({ retries: 0, timeout: 90_000 });

const EMAIL = `e2e-knowledge-parallel-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const TOPICS = 12;
const ROUNDS = 8;

const secrets = new WeakMap<Page, string>();

const range = (length: number) => Array.from({ length }, (_, i) => i);

type ToolResult = { isError?: boolean; content: { text: string }[] };

const call = async <T>(page: Page, name: string, args: unknown): Promise<T> => {
  const response = await page.request.post(API_ROUTER.mcp(), {
    headers: { Authorization: `Bearer ${secrets.get(page)!}` },
    data: {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    },
  });
  const { result } = (await response.json()) as { result?: ToolResult };
  const text = result?.content[0]?.text ?? `HTTP ${response.status()}`;
  if (!result || result.isError) throw new Error(`${name}: ${text}`);
  return JSON.parse(text) as T;
};

const createCatalog = async (page: Page, name: string) =>
  (await call<{ id: string }>(page, 'create_knowledge_catalog', { name })).id;

const commands = {
  'i register and issue an mcp token': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    const res = await ctx.page.request.post(API_ROUTER.mcpTokens(), {
      data: { name: 'Parallel', ttlDays: 7 },
    });
    expect(res.status()).toBe(201);
    const { data } = (await res.json()) as { data: { token: string } };
    secrets.set(ctx.page, data.token);
  },

  'topics and lessons created at once take distinct positions': async ({
    page,
  }) => {
    const catalogId = await createCatalog(page, 'Jeden katalog');
    await Promise.all(
      range(TOPICS).map((n) =>
        n % 2
          ? call(page, 'create_knowledge_topic', { catalogId, title: `T${n}` })
          : call(page, 'create_knowledge_lesson', {
              catalogId,
              title: `L${n}`,
              reels: ['rolka'],
            }),
      ),
    );
    const { items } = await call<{ items: { position: number }[] }>(
      page,
      'list_knowledge_topics',
      { catalogId, limit: 100 },
    );
    expect(items.map((t) => t.position).sort((a, b) => a - b)).toEqual(
      range(TOPICS),
    );
  },

  'lessons sharing new tags in two catalogs at once all succeed': async ({
    page,
  }) => {
    const catalogs = [
      await createCatalog(page, 'Lewy'),
      await createCatalog(page, 'Prawy'),
    ];
    for (const round of range(ROUNDS)) {
      const tags = [`a-${round}`, `b-${round}`];
      // Opposite order on the two sides: the shape that deadlocks.
      await Promise.all(
        catalogs.map((catalogId, side) =>
          call(page, 'create_knowledge_lesson', {
            catalogId,
            title: `Lekcja ${round}`,
            tags: side ? [...tags].reverse() : tags,
            reels: ['rolka'],
          }),
        ),
      );
    }
    const { items } = await call<{ items: { topicCount: number }[] }>(
      page,
      'list_knowledge_tags',
      {},
    );
    expect(items.map((t) => t.topicCount)).toEqual(
      range(ROUNDS * 2).map(() => 2),
    );
  },
} satisfies CommandRegistry<Ctx>;

test('parallel mcp creates keep positions and tags unique', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register and issue an mcp token'],
    ['topics and lessons created at once take distinct positions'],
    ['lessons sharing new tags in two catalogs at once all succeed'],
  );
});
