import { expect, type Page } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

/** Supported breakpoints (px): the widths the layout is specified for. */
const WIDTHS = [320, 480, 640, 768, 1024, 1280, 1440, 1920];

const TILES = [
  'dashboard:finance',
  'dashboard:time',
  'dashboard:knowledge',
  'dashboard:notifications',
] as const;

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
    categories: ['Jedzenie', 'Dom', 'Transport'].map((name, i) => ({
      categoryId: `c-${i}`,
      name,
      color: '#22c55e',
      amount: 400 - i * 100,
      pct: 40 - i * 10,
    })),
  },
};

const NOTHING = {
  knowledge: {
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
  },
  notifications: { code: 200, data: [], nextCursor: null, unread: 0 },
  time: {
    code: 200,
    data: {
      categories: [],
      priorities: [],
      statuses: [],
      tasks: [],
      backlog: [],
      templates: [],
    },
  },
};

/** A gate the test opens itself, once it has measured the skeletons. */
const createGate = () => {
  let open = () => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { open: () => open(), opened };
};

/** Answers only once `gate` opens, however long the page takes to boot. */
const stubHeld = async (
  page: Page,
  gate: Promise<void>,
  path: string,
  body: unknown,
) =>
  page.route(`**${path.split('?')[0]}**`, async (route) => {
    await gate;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });

const heights = (page: Page) =>
  Promise.all(
    TILES.map(async (id) =>
      Math.round(
        (await page.locator(`[data-e2e="${id}"]`).boundingBox())?.height ?? 0,
      ),
    ),
  );

for (const width of WIDTHS) {
  test.describe(`dashboard at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('tiles keep their height when data arrives', async ({ page }) => {
      await signInAsTestUser(page);
      const data = createGate();
      for (const [path, body] of [
        [API_ROUTER.finance({ kind: 'month', from: '' }), FINANCE],
        [API_ROUTER.time({ to: '' }), NOTHING.time],
        [API_ROUTER.knowledge(), NOTHING.knowledge],
        [API_ROUTER.notifications(), NOTHING.notifications],
      ] as const)
        await stubHeld(page, data.opened, path, body);

      await page.goto(APP_ROUTER.dashboard());
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(4);
      const loading = await heights(page);

      data.open();
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const loaded = await heights(page);

      loaded.forEach((height, i) =>
        expect(Math.abs(height - loading[i])).toBeLessThanOrEqual(16),
      );
    });
  });
}
