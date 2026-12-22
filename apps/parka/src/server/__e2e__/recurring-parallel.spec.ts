import { expect, type APIResponse, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * Screens read in parallel, and every read creates what recurring rules owe:
 * whoever loses that race must neither fail nor create a second copy. Against
 * the real Supabase backend, where the race lives.
 */

// A retry would hide the very race this spec is about.
test.describe.configure({ retries: 0, timeout: 90_000 });

const EMAIL = `e2e-parallel-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const ZONE = 'UTC';
const CATEGORY = 'par-cat';

const ROUNDS = 8;
const RULES = 4;
const READERS = 4;

/** `YYYY-MM-DD` of the UTC day `offset` days from today. */
const day = (offset: number): string => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

/** Three weekly payments are due: day(-20), day(-13), day(-6). */
const DUE = [day(-20), day(-13), day(-6)];

const range = (length: number) => Array.from({ length }, (_, i) => i);

const ruleNames = (round: number) =>
  range(RULES).map((n) => `Rule ${round}-${n}`);

const failures = async (responses: APIResponse[]) =>
  Promise.all(
    responses
      .filter((r) => !r.ok())
      .map(async (r) => `${r.status()} ${r.url()} ${await r.text()}`),
  );

const data = async <T>(page: Page, path: string): Promise<T> =>
  ((await (await page.request.get(path)).json()) as { data: T }).data;

const commands = {
  'i register and create a category': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto('about:blank');
    const res = await ctx.page.request.post(API_ROUTER.categories(), {
      data: { id: CATEGORY, name: 'Kultura', icon: 'star', color: '#ff0000' },
    });
    expect(res.status()).toBe(201);
  },

  'screens read at once never fail while payments come due': async ({
    page,
  }) => {
    for (const round of range(ROUNDS)) {
      const created = await Promise.all(
        ruleNames(round).map((name) =>
          page.request.post(API_ROUTER.recurring(), {
            data: {
              id: name,
              name,
              cost: 45,
              interval: 'weekly',
              startDate: DUE[0],
              endDate: null,
              active: true,
              paymentMethod: 'card',
              categoryId: CATEGORY,
              items: [
                {
                  id: `${name}:item`,
                  name: 'Plan',
                  unitPrice: 45,
                  quantity: 1,
                  discount: 0,
                  categoryId: CATEGORY,
                },
              ],
            },
          }),
        ),
      );
      expect(await failures(created)).toEqual([]);
      const reads = range(READERS).flatMap(() => [
        API_ROUTER.expenses({ tz: ZONE }),
        API_ROUTER.recurring({ tz: ZONE }),
        API_ROUTER.finance({ kind: 'month', from: day(0), tz: ZONE }),
      ]);
      const responses = await Promise.all(
        reads.map((path) => page.request.get(path)),
      );
      expect(await failures(responses)).toEqual([]);
    }
  },

  'every due payment was charged exactly once': async ({ page }) => {
    const expenses = await data<
      { merchant: string; occurrenceDate: string; items: unknown[] }[]
    >(page, API_ROUTER.expenses({ tz: ZONE }));
    for (const name of range(ROUNDS).flatMap(ruleNames)) {
      const own = expenses.filter((e) => e.merchant === name);
      expect(own.map((e) => e.occurrenceDate).sort()).toEqual(DUE);
      expect(own.map((e) => e.items.length)).toEqual([1, 1, 1]);
    }
  },

  'every charged payment was announced exactly once': async ({ page }) => {
    const accrued: { rule: { name: string }; days: string[] }[] = [];
    let cursor: string | null = null;
    do {
      const query: string = cursor
        ? `&cursor=${encodeURIComponent(cursor)}`
        : '';
      const res = await page.request.get(
        `${API_ROUTER.notifications()}?limit=50${query}`,
      );
      const body = (await res.json()) as {
        data: {
          kind: string;
          payload: { rule: { name: string }; days: string[] } | null;
        }[];
        nextCursor: string | null;
      };
      for (const n of body.data)
        if (n.kind === 'recurring-accrued' && n.payload)
          accrued.push(n.payload);
      cursor = body.nextCursor;
    } while (cursor);
    for (const name of range(ROUNDS).flatMap(ruleNames)) {
      const days = accrued
        .filter((p) => p.rule.name === name)
        .flatMap((p) => p.days);
      expect(days.sort()).toEqual(DUE);
    }
  },

  'tasks of a series read at once are created exactly once': async ({
    page,
  }) => {
    const lists = await data<{
      categories: { id: string }[];
      priorities: { id: string }[];
    }>(page, API_ROUTER.time({ to: day(0), tz: ZONE }));
    for (const round of range(ROUNDS)) {
      const created = await Promise.all(
        ruleNames(round).map((title) =>
          page.request.post('/api/time/recurring/', {
            data: {
              id: title,
              title,
              description: null,
              categoryId: lists.categories[0]!.id,
              priorityId: lists.priorities[0]!.id,
              at: null,
              interval: 'daily',
              startDate: day(0),
              endDate: day(2),
              active: true,
            },
          }),
        ),
      );
      expect(await failures(created)).toEqual([]);
      const path = API_ROUTER.time({ from: day(0), to: day(2), tz: ZONE });
      const responses = await Promise.all(
        range(READERS * 3).map(() => page.request.get(path)),
      );
      expect(await failures(responses)).toEqual([]);
    }
    const { tasks } = await data<{ tasks: { title: string; day: string }[] }>(
      page,
      API_ROUTER.time({ from: day(0), to: day(2), tz: ZONE }),
    );
    for (const title of range(ROUNDS).flatMap(ruleNames)) {
      const days = tasks.filter((t) => t.title === title).map((t) => t.day);
      expect(days.sort()).toEqual([day(0), day(1), day(2)]);
    }
  },
} satisfies CommandRegistry<Ctx>;

test('parallel reads create recurring payments and tasks once', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register and create a category'],
    ['screens read at once never fail while payments come due'],
    ['every due payment was charged exactly once'],
    ['every charged payment was announced exactly once'],
    ['tasks of a series read at once are created exactly once'],
  );
});
