import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * Agents write courses in parallel: every call must succeed, topics, reels,
 * categories and catalogs must take distinct positions and a new tag must be
 * stored once. The web demo course started twice is stored once too.
 * Against the real Supabase backend, where the race lives.
 */

// A retry would hide the very race this spec is about.
test.describe.configure({ retries: 0, timeout: 90_000 });

const EMAIL = `e2e-knowledge-parallel-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const TOPICS = 12;
const ROUNDS = 8;
const PARALLEL = 12;
const DEMO_TOPICS = 10;

const secrets = new WeakMap<Page, string>();

const range = (length: number) => Array.from({ length }, (_, i) => i);

type Positioned = { position: number };

const positions = (items: Positioned[]) =>
  items.map((item) => item.position).sort((a, b) => a - b);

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

/** Starts the sample course twice at once, as two open tabs would. */
const createDemoTwice = async (page: Page) => {
  const responses = await Promise.all(
    range(2).map(() =>
      page.request.post(API_ROUTER.knowledgeDemo(), {
        headers: { Origin: new URL(page.url()).origin },
        data: {},
      }),
    ),
  );
  return Promise.all(
    responses.map(async (response) => ({
      status: response.status(),
      body: (await response.json()) as {
        data?: { catalogId: string; topicIds: string[] };
      },
    })),
  );
};

/** One run created the course, the other reported it; one catalog is stored. */
const expectOneDemoCourse = async (page: Page) => {
  const results = await createDemoTwice(page);

  expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
    200, 201,
  ]);
  expect(results[0]!.body.data).toEqual(results[1]!.body.data);
  expect(results[0]!.body.data!.topicIds).toHaveLength(DEMO_TOPICS);
  const { items } = await call<{ items: { name: string }[] }>(
    page,
    'list_knowledge_catalogs',
    {},
  );
  expect(items.map((c) => c.name)).toEqual(['Nauka Supabase']);
};

const commands = {
  'i register and issue an mcp token': async (ctx, email: string) => {
    await registerAndConfirm(ctx, email, PASSWORD);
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

  'reels created at once take distinct positions': async ({ page }) => {
    const catalogId = await createCatalog(page, 'Rolki');
    const topic = await call<{ id: string }>(page, 'create_knowledge_topic', {
      catalogId,
      title: 'Temat',
    });
    await Promise.all(
      range(PARALLEL).map((n) =>
        call(page, 'create_knowledge_reel', {
          topicId: topic.id,
          body: `rolka ${n}`,
        }),
      ),
    );
    const { reels } = await call<{ reels: Positioned[] }>(
      page,
      'get_knowledge_topic',
      { id: topic.id },
    );
    expect(positions(reels)).toEqual(range(PARALLEL));
  },

  'categories and catalogs created at once take distinct positions': async ({
    page,
  }) => {
    for (const kind of ['category', 'catalog'] as const) {
      const list = `list_knowledge_${kind === 'category' ? 'categories' : 'catalogs'}`;
      const before = await call<{ items: Positioned[] }>(page, list, {});
      await Promise.all(
        range(PARALLEL).map((n) =>
          call(page, `create_knowledge_${kind}`, { name: `Naraz ${n}` }),
        ),
      );
      const after = await call<{ items: Positioned[] }>(page, list, {});
      expect(after.items.length).toBe(before.items.length + PARALLEL);
      expect(positions(after.items), kind).toEqual(range(after.items.length));
    }
  },

  'the demo course started twice at once is stored once': async ({ page }) => {
    await expectOneDemoCourse(page);
  },

  'i already have the demo category and tags': async ({ page }) => {
    await call(page, 'create_knowledge_category', { name: 'Bazy danych' });
    await call(page, 'create_knowledge_tag', { name: 'Supabase' });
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
    ['i register and issue an mcp token', EMAIL],
    ['topics and lessons created at once take distinct positions'],
    ['reels created at once take distinct positions'],
    ['categories and catalogs created at once take distinct positions'],
    ['lessons sharing new tags in two catalogs at once all succeed'],
  );
});

test('parallel demo creations of a new account both succeed', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register and issue an mcp token', `demo-${EMAIL}`],
    ['the demo course started twice at once is stored once'],
  );
});

test('parallel demo creations reuse stored metadata', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i register and issue an mcp token', `reuse-${EMAIL}`],
    ['i already have the demo category and tags'],
    ['the demo course started twice at once is stored once'],
  );
});
