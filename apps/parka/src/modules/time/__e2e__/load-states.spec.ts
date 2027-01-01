import { expect, type Page, type Route } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';

/** Failed and slow reads of the time module on a stubbed API, on a wide screen. */

const EMPTY_DATA = {
  categories: [],
  priorities: [],
  statuses: [],
  tasks: [],
  backlog: [],
  templates: [],
};

const answer = (route: Route, status: number, body: object) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify({ code: status, ...body }),
  });

const onRead = (page: Page, handler: (route: Route) => unknown) =>
  page.route((url) => url.pathname === '/api/time/', handler);

test.use({ viewport: { width: 1280, height: 800 } });

test('load error spans the width of the view', async ({ page, getByE2e }) => {
  await signInAsTestUser(page);
  await onRead(page, (route) =>
    answer(route, 500, { message: 'Database unavailable' }),
  );
  await page.goto(APP_ROUTER.time());

  const card = getByE2e('time:load-error');
  await expect(card).toBeVisible();
  const view = await page.getByRole('main').boundingBox();
  const box = await card.boundingBox();

  expect(box!.width).toBeGreaterThan(view!.width * 0.9);
  await expect(
    card.getByRole('button', { name: 'Spróbuj ponownie' }),
  ).toBeInViewport({ ratio: 1 });
});

test('a failure without a message still shows the error card', async ({
  page,
  getByE2e,
}) => {
  await signInAsTestUser(page);
  await onRead(page, (route) => answer(route, 500, {}));
  await page.goto(APP_ROUTER.time());

  const card = getByE2e('time:load-error');
  await expect(card).toContainText('Serwer nie podał przyczyny błędu.');
  await expect(
    card.getByRole('button', { name: 'Spróbuj ponownie' }),
  ).toBeVisible();
});

test('empty next year shows a placeholder while it loads', async ({
  page,
  getByE2e,
}) => {
  await signInAsTestUser(page);
  let reads = 0;
  // The second read, past the year, never ends.
  await onRead(page, (route) => {
    reads += 1;
    if (reads === 1) return answer(route, 200, { data: EMPTY_DATA });
    return undefined;
  });
  await page.goto(APP_ROUTER.timeYear({ date: '2026-10-20' }));
  await expect(getByE2e('time:empty')).toBeVisible();

  await page.getByRole('button', { name: 'Następny okres' }).click();

  await expect(getByE2e('time:skeleton')).toBeVisible();
  await expect(getByE2e('time:empty')).toBeHidden();
});
