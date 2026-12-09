import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { signInAsTestUser } from '@/__e2e__/session';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(body),
});

const FINANCE = {
  code: 200,
  data: {
    total: 1250,
    change: 12,
    previousTotal: 1100,
    userName: 'Ala',
    transactions: 9,
    dailyAverage: 41.5,
    series: [],
    previousSeries: [],
    monthlyLimit: 2000,
    categories: [
      {
        categoryId: 'c-1',
        name: 'Jedzenie',
        color: '#22c55e',
        amount: 1250,
        pct: 100,
      },
    ],
  },
};

/** Path part only: the stub answers whatever the query. */
const pathOf = (url: string): string => url.split('?')[0];

const stub = async (page: Page, path: string, body: unknown) =>
  page.route(`**${path}**`, (route) => route.fulfill(json(body)));

const commands = {
  'i have data in finance and a broken time module': async ({ page }) => {
    await signInAsTestUser(page);
    await stub(
      page,
      pathOf(API_ROUTER.finance({ kind: 'month', from: '' })),
      FINANCE,
    );
    await page.route(`**${pathOf(API_ROUTER.time({ to: '' }))}**`, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ code: 500, message: 'boom' }),
      }),
    );
    await stub(page, API_ROUTER.knowledge(), {
      code: 200,
      data: {
        categories: [],
        catalogs: [],
        tags: [],
        topics: [],
        summary: {
          topics: 0,
          startedTopics: 0,
          doneTopics: 0,
          reels: 0,
          doneReels: 0,
        },
      },
    });
    await stub(page, API_ROUTER.notifications(), {
      code: 200,
      data: [],
      nextCursor: null,
      unread: 0,
    });
  },
  'i open the dashboard from the navigation': async ({ page }) => {
    await page.goto(APP_ROUTER.notifications());
    await page
      .getByRole('navigation', { name: 'Nawigacja główna' })
      .locator('visible=true')
      .getByRole('link', { name: 'Pulpit' })
      .click();
    await expect(page).toHaveURL(new RegExp(`${APP_ROUTER.dashboard()}$`));
  },
  'i see the month spend under the summary title': async ({
    page,
    getByE2e,
  }) => {
    await expect(getByE2e('dashboard:finance-total')).toContainText('1250,00');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Podsumowanie' }),
    ).toBeVisible();
  },
  'only the time widget shows an error': async ({ getByE2e }) => {
    await expect(getByE2e('dashboard:time')).toContainText(
      'DASHBOARD_TIME_LOAD',
    );
    await expect(getByE2e('dashboard:knowledge')).toContainText(
      'Biblioteka wiedzy jest pusta',
    );
    await expect(getByE2e('dashboard:notifications')).toContainText(
      'Brak powiadomień',
    );
  },
  'the dashboard has no a11y violations': async ({ page }) => {
    await expectNoA11yViolations(page);
  },
} satisfies CommandRegistry<Ctx>;

for (const [name, viewport] of [
  ['narrow', { width: 390, height: 844 }],
  ['wide', { width: 1440, height: 900 }],
] as const) {
  test.describe(`on a ${name} screen`, () => {
    test.use({ viewport });

    test('dashboard sums up modules and isolates failures', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have data in finance and a broken time module'],
        ['i open the dashboard from the navigation'],
        ['i see the month spend under the summary title'],
        ['only the time widget shows an error'],
        ['the dashboard has no a11y violations'],
      );
    });
  });
}
