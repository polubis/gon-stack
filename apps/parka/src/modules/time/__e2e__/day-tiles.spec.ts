import { expect, type Locator, type Page } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * The two tiles of the day view (regular and recurring tasks) on a stubbed
 * API: one size, held from the skeleton on, and each "show all" lists only the
 * tasks of its own tile.
 */

const DAY = '2026-10-20';

const task = (id: string, title: string, recurringId: string | null) => ({
  id,
  key: null,
  title,
  description: null,
  categoryId: 'work',
  priorityId: 'medium',
  day: DAY,
  at: null,
  done: false,
  inProgress: false,
  statusId: null,
  device: null,
  recurringId,
  recurringInterval: recurringId ? 'daily' : null,
  occurrenceDate: recurringId ? DAY : null,
});

const TASKS = [
  ...Array.from({ length: 9 }, (_, i) =>
    task(`t-${i}`, `Zwykłe ${i + 1}`, null),
  ),
  task('c-1', 'Cykliczne 1', 'r-1'),
];

/** Answers `GET /api/time/` only once `release` is called. */
const stubTime = async (page: Page) => {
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
            tasks: TASKS,
            backlog: [],
            templates: [],
          },
        }),
      });
    },
  );
  return () => release();
};

/** Size and place of a tile inside the column, free of scroll and animations. */
const boxOf = (tile: Locator) =>
  tile.evaluate((el: HTMLElement) => ({
    top:
      el.offsetTop -
      (el.parentElement!.firstElementChild as HTMLElement).offsetTop,
    width: el.offsetWidth,
    height: el.offsetHeight,
  }));

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
]) {
  test(`day tiles keep one size from the skeleton on, ${viewport.width}px`, async ({
    page,
    getByE2e,
  }) => {
    await page.setViewportSize(viewport);
    await signInAsTestUser(page);
    const release = await stubTime(page);
    await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);

    const skeletons = getByE2e('time:skeleton').locator(
      getByE2e('time:tile-skeleton'),
    );
    await expect(skeletons).toHaveCount(2);
    const before = [
      await boxOf(skeletons.first()),
      await boxOf(skeletons.last()),
    ];
    release();

    const regular = getByE2e('time:day-tile:regular');
    const recurring = getByE2e('time:day-tile:recurring');
    await expect(recurring).toBeVisible();
    expect(await boxOf(regular)).toEqual(before[0]);
    expect(await boxOf(recurring)).toEqual(before[1]);
    expect(before[0]!.height).toBe(before[1]!.height);
    expect(before[0]!.width).toBe(before[1]!.width);
  });
}

test('show all of a day tile lists only the tasks of that tile', async ({
  page,
  getByE2e,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsTestUser(page);
  (await stubTime(page))();
  await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);

  const dialog = getByE2e('time:period-dialog');
  await getByE2e('time:day-tile:regular')
    .locator(getByE2e('time:day-toggle'))
    .click();
  await expect(dialog).toContainText('Zwykłe 9');
  await expect(dialog).not.toContainText('Cykliczne 1');

  await page.goBack();
  await expect(dialog).toBeHidden();

  await page.goto(
    `${APP_ROUTER.time()}?date=${DAY}&modal=period:${DAY}_${DAY}_recurring`,
  );
  await expect(dialog).toContainText('Cykliczne 1');
  await expect(dialog).not.toContainText('Zwykłe 1');
});
