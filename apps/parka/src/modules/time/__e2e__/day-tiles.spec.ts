import { expect, type Locator, type Page } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * The task card of the day view (regular and recurring tasks together) on a
 * stubbed API: one size, held from the skeleton on and across days, and "show
 * all" lists every task and marks the recurring one.
 */

const DAY = '2026-10-20';

const task = (
  id: string,
  title: string,
  recurringId: string | null,
  day = DAY,
) => ({
  id,
  key: null,
  title,
  description: null,
  categoryId: 'work',
  priorityId: 'medium',
  day,
  at: null,
  done: false,
  inProgress: false,
  statusId: null,
  device: null,
  recurringId,
  recurringInterval: recurringId ? 'daily' : null,
  occurrenceDate: recurringId ? day : null,
});

const TASKS = [
  ...Array.from({ length: 9 }, (_, i) =>
    task(`t-${i}`, `Zwykłe ${i + 1}`, null),
  ),
  task('c-1', 'Cykliczne 1', 'r-1'),
  task('t-next', 'Jutrzejsze', null, '2026-10-21'),
];

/** Answers `GET /api/time/` only once `release` is called. */
const stubTime = async (page: Page, tasks = TASKS) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname === '/api/time/',
    async (route) => {
      await held;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            categories: [
              {
                id: 'work',
                name: 'Praca',
                icon: 'briefcase',
                color: '#2563eb',
              },
            ],
            priorities: [{ id: 'medium', name: 'Średni', value: 5 }],
            statuses: [{ id: 'in_progress', name: 'W trakcie' }],
            tasks,
            backlog: [],
            templates: [],
          },
        }),
      });
    },
  );
  return () => release();
};

/** Size of the card, free of scroll and animations. */
const boxOf = (card: Locator) =>
  card.evaluate((el: HTMLElement) => ({
    width: el.offsetWidth,
    height: el.offsetHeight,
  }));

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`day card keeps its height from the skeleton on and on an empty day, ${viewport.width}px`, async ({
    page,
    getByE2e,
  }) => {
    await page.setViewportSize(viewport);
    await signInAsTestUser(page);
    const release = await stubTime(page);
    await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);

    const skeleton = getByE2e('time:skeleton').locator(
      getByE2e('time:tile-skeleton'),
    );
    await expect(skeleton).toHaveCount(1);
    const before = await boxOf(skeleton);
    release();

    const card = getByE2e('time:day-tile');
    await expect(card).toContainText('Zwykłe 1');
    expect(await boxOf(card)).toEqual(before);

    const next = page.getByRole('button', { name: 'Następny okres' });
    await next.click();
    await expect(card).toContainText('Jutrzejsze');
    await expect(card.locator(getByE2e('time:day-toggle'))).toHaveCount(0);
    expect((await boxOf(card)).height).toBe(before.height);

    await next.click();
    await expect(card).toContainText('Brak zadań');
    // An empty day has no statistics beside it, so only the height must hold.
    await expect
      .poll(async () => (await boxOf(card)).height)
      .toBe(before.height);
  });
}

test('show all of the day card lists every task and marks the recurring one', async ({
  page,
  getByE2e,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsTestUser(page);
  (await stubTime(page))();
  await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);

  const dialog = getByE2e('time:period-dialog');
  await getByE2e('time:day-tile').locator(getByE2e('time:day-toggle')).click();

  await expect(dialog).toContainText('Zwykłe 9');
  await expect(dialog).toContainText('Cykliczne 1');
  await expect(dialog.locator(getByE2e('time:recurring-mark'))).toHaveCount(1);
});

test('a long task title takes at most two lines', async ({
  page,
  getByE2e,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsTestUser(page);
  const long = 'Bardzo długi tytuł zadania '.repeat(20).trim();
  (await stubTime(page, [task('long-1', long, null)]))();
  await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);

  const title = getByE2e('time:task-info:long-1').locator('span');
  await expect(title).toBeVisible();
  const { lines, clamped } = await title.evaluate((el: HTMLElement) => ({
    lines: Math.round(
      el.getBoundingClientRect().height /
        parseFloat(getComputedStyle(el).lineHeight),
    ),
    clamped: getComputedStyle(el).webkitLineClamp,
  }));
  expect(clamped).toBe('2');
  expect(lines).toBeLessThanOrEqual(2);
});
