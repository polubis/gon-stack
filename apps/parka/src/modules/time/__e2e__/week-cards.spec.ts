import { expect } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * The week cards on a stubbed API at in-between widths (not only the
 * breakpoints): no sideways scroll and the task title always keeps room to read.
 */

const DAYS = [
  '2026-10-19',
  '2026-10-20',
  '2026-10-21',
  '2026-10-22',
  '2026-10-23',
  '2026-10-24',
  '2026-10-25',
];

const TASKS = DAYS.map((day, i) => ({
  id: `t-${i}`,
  key: null,
  title: 'Przygotować kwartalny przegląd planu całego zespołu',
  description: null,
  categoryId: 'work',
  priorityId: 'medium',
  day,
  at: i % 2 ? '09:30' : null,
  done: false,
  inProgress: i % 3 === 0,
  statusId: null,
  device: null,
  recurringId: null,
  recurringInterval: null,
  occurrenceDate: null,
}));

/** Narrowest title that still reads, in CSS px (about twelve characters). */
const MIN_TITLE_WIDTH = 96;

for (const width of [
  320, 340, 420, 560, 700, 850, 950, 1100, 1350, 1600, 1920,
]) {
  test(`week cards stay readable without sideways scroll, ${width}px`, async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await signInAsTestUser(page);
    await page.route(
      (url) => url.pathname === '/api/time/',
      (route) =>
        route.fulfill({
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
        }),
    );
    await page.goto(APP_ROUTER.timeWeek({ date: DAYS[0] }));

    await expect(getByE2e('time:week')).toBeVisible();
    const titles = getByE2ePrefix('time:task-info:');
    await expect(titles).toHaveCount(DAYS.length);

    const widths = await titles.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().width),
    );
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(MIN_TITLE_WIDTH);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}
