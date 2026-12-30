import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * What only the real database decides about time metadata: a repeated create
 * writes one row, a used category or priority cannot be removed, and the
 * stored steps replace each other.
 */

const EMAIL = `e2e-time-meta-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

const CATEGORY = {
  id: 'meta-cat',
  name: 'Praca',
  icon: 'home',
  color: '#112233',
};
const PRIORITY = { id: 'meta-pri', name: 'Wysoki', value: 8 };
const PROGRESS = { id: 'in_progress', name: 'W trakcie' };
const REVIEW = { id: 'review', name: 'Do sprawdzenia' };

/** A body-less DELETE looks like a cross-site form to Astro. */
const del = (page: Page, path: string) =>
  page.request.delete(path, {
    headers: { 'Content-Type': 'application/json' },
  });

const board = async (page: Page) =>
  (await (await page.request.get(API_ROUTER.time({ to: '2026-01-31' }))).json())
    .data;

const commands = {
  'i register and sign in': async (ctx) => {
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto('about:blank');
  },
  'i create the same category and priority twice': async ({ page }) => {
    for (let i = 0; i < 2; i++) {
      const category = await page.request.post(API_ROUTER.timeCategories(), {
        data: CATEGORY,
      });
      const priority = await page.request.post(API_ROUTER.timePriorities(), {
        data: PRIORITY,
      });
      expect([category.status(), priority.status()]).toEqual([201, 201]);
    }
  },
  'each is stored once': async ({ page }) => {
    const data = await board(page);
    // A new account already has starter labels next to these.
    const own = (list: { id: string }[], id: string) =>
      list.filter((item) => item.id === id);
    expect(own(data.categories, CATEGORY.id)).toEqual([CATEGORY]);
    expect(own(data.priorities, PRIORITY.id)).toEqual([PRIORITY]);
  },
  'i create a task that uses them': async ({ page }) => {
    const res = await page.request.post(API_ROUTER.timeTasks(), {
      data: {
        id: 'meta-task',
        title: 'Raport',
        description: null,
        categoryId: CATEGORY.id,
        priorityId: PRIORITY.id,
        day: '2026-01-15',
        at: null,
        done: false,
      },
    });
    expect(res.status()).toBe(201);
  },
  'removing the used category or priority is refused': async ({ page }) => {
    const category = await del(page, API_ROUTER.timeCategoryById(CATEGORY.id));
    const priority = await del(page, API_ROUTER.timePriorityById(PRIORITY.id));
    expect([category.status(), priority.status()]).toEqual([409, 409]);
  },
  'i save two steps and then only the built-in one': async ({ page }) => {
    for (const statuses of [[REVIEW, PROGRESS], [PROGRESS]]) {
      const res = await page.request.put(API_ROUTER.timeStatuses(), {
        data: { statuses },
      });
      expect(res.status()).toBe(200);
    }
  },
  'only the built-in step is left': async ({ page }) => {
    expect((await board(page)).statuses).toEqual([PROGRESS]);
  },
} satisfies CommandRegistry<Ctx>;

test('time metadata keeps one row, stays while used and replaces steps', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i register and sign in'],
    ['i create the same category and priority twice'],
    ['each is stored once'],
    ['i create a task that uses them'],
    ['removing the used category or priority is refused'],
    ['i save two steps and then only the built-in one'],
    ['only the built-in step is left'],
  );
});
