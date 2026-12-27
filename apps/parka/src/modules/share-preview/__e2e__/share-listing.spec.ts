import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { API_ROUTER } from '@/shared/router/routes';

/** A shared link lists its lessons like the app: numbers, filters, "new" marks. */

const lesson = (id: string, title: string) => ({
  id,
  title,
  description: '',
  reels: [{ id: `${id}-r`, body: title }],
});

const LESSONS = [lesson('t-1', 'Joiny'), lesson('t-2', 'Agregaty')];

const commands = {
  'the link has limits': async ({ page }, savedTo: 'account' | 'device') => {
    await page.route(`**${API_ROUTER.shareOpen()}`, (route) =>
      route.fulfill({
        json: {
          code: 200,
          data: {
            name: 'Kurs dla zespołu',
            expiresAt: '2031-03-04T12:30:00.000Z',
            remainingViews: 4,
            catalogs: [
              { id: 'c-1', name: 'SQL', description: '', topics: LESSONS },
            ],
          },
        },
      }),
    );
    // Held back, so the page can be measured while the marks load.
    await page.route(`**${API_ROUTER.shareProgress()}`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.fulfill({
        json: { code: 200, data: { done: [], savedTo } },
      });
    });
    await page.route(`**${API_ROUTER.shareRating()}`, (route) =>
      route.fulfill({ json: { code: 200, data: { ratings: {} } } }),
    );
  },

  'the header fits at width': async (
    { page, getByE2e },
    width: number,
    savedTo: string,
  ) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/share/kurs/');
    const list = getByE2e('share-preview:catalog:c-1');
    await expect(
      page.getByRole('status', { name: 'Ładowanie postępu' }),
    ).toBeVisible();
    // Entry animations move the page for a moment.
    const settle = () =>
      page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished),
        ),
      );
    await settle();
    const before = await list.boundingBox();
    await expect(getByE2e('share-preview:progress')).toContainText(savedTo);
    await settle();
    expect(await list.boundingBox()).toEqual(before);
    await expect(getByE2e('share-preview:limits')).toContainText(
      'Pozostało wejść: 4',
    );
    await expect(getByE2e('knowledge:filters-open')).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  },

  'the link holds lessons': async (
    { page },
    count: number,
    catalogs: number = 1,
  ) => {
    const topics = [...LESSONS, lesson('t-3', 'Indeksy')].slice(0, count);
    await page.route(`**${API_ROUTER.shareOpen()}`, (route) =>
      route.fulfill({
        json: {
          code: 200,
          data: {
            name: 'Kurs dla zespołu',
            expiresAt: null,
            remainingViews: null,
            catalogs: [
              { id: 'c-1', name: 'SQL', description: '', topics },
              { id: 'c-2', name: 'Git', description: '', topics: [] },
            ].slice(0, catalogs),
          },
        },
      }),
    );
    await page.route(`**${API_ROUTER.shareProgress()}`, (route) =>
      route.fulfill({
        json: { code: 200, data: { done: [], savedTo: 'device' } },
      }),
    );
    await page.route(`**${API_ROUTER.shareRating()}`, (route) =>
      route.fulfill({ json: { code: 200, data: { ratings: {} } } }),
    );
  },

  'i open the link': async ({ page, getByE2e }) => {
    await page.goto('/share/kurs/');
    await expect(getByE2e('knowledge:summary')).toBeVisible();
  },

  'lesson is numbered': async (
    { getByE2e },
    id: string,
    description: string,
  ) => {
    await expect(
      getByE2e(`share-preview:open:${id}`),
    ).toHaveAccessibleDescription(description);
  },

  'i sort by name': async ({ page, getByE2e }) => {
    await getByE2e('knowledge:filters-open').click();
    await page.getByRole('radio', { name: 'Nazwa' }).click();
    await getByE2e('knowledge:filters-apply').click();
  },

  'the catalog controls are disabled': async ({ getByE2e }, name: string) => {
    await expect(getByE2e('knowledge:catalog-label')).toHaveText(name);
    await expect(getByE2e('knowledge:catalog-prev')).toBeDisabled();
    await expect(getByE2e('knowledge:catalog-picker')).toBeDisabled();
    await expect(getByE2e('knowledge:catalog-next')).toBeDisabled();
  },

  'the filters catalog picker is': async (
    { getByE2e },
    state: 'enabled' | 'disabled',
  ) => {
    await getByE2e('knowledge:filters-open').click();
    await expect(getByE2e('knowledge:filters-drawer')).toBeVisible();
    await expect(getByE2e('knowledge:filters-catalog-picker')).toBeEnabled({
      enabled: state === 'enabled',
    });
    await getByE2e('knowledge:filters-apply').click();
    await expect(getByE2e('knowledge:filters-drawer')).toBeHidden();
  },

  'i step to the next catalog': async ({ getByE2e }, name: string) => {
    await getByE2e('knowledge:catalog-next').click();
    await expect(getByE2e('knowledge:catalog-label')).toHaveText(name);
  },

  'the first lesson is': async ({ getByE2ePrefix }, title: string) => {
    await expect(getByE2ePrefix('share-preview:topic:').first()).toContainText(
      title,
    );
  },
} satisfies CommandRegistry<Ctx>;

test('a visitor finds lessons by number and sees what is new', async ({
  page,
  getByE2e,
  getByE2ePrefix,
}) => {
  await interpreter(commands, { page, getByE2e, getByE2ePrefix })(
    ['the link holds lessons', 2],
    ['i open the link'],
    ['lesson is numbered', 't-2', 'Numer 2'],
    ['the link holds lessons', 3],
    ['i open the link'],
    ['lesson is numbered', 't-3', 'Numer 3, nowe'],
    ['i sort by name'],
    ['the first lesson is', 'Agregaty'],
    ['lesson is numbered', 't-3', 'Numer 3, nowe'],
  );
});

test('a visitor can switch catalogs only when there is a choice', async ({
  page,
  getByE2e,
  getByE2ePrefix,
}) => {
  await interpreter(commands, { page, getByE2e, getByE2ePrefix })(
    ['the link holds lessons', 2],
    ['i open the link'],
    ['the catalog controls are disabled', 'SQL'],
    ['the filters catalog picker is', 'disabled'],
    ['the link holds lessons', 2, 2],
    ['i open the link'],
    ['the filters catalog picker is', 'enabled'],
    ['i step to the next catalog', 'Git'],
  );
});

for (const [savedTo, note] of [
  ['account', 'na Twoim koncie'],
  ['device', 'tylko dla tej przeglądarki'],
] as const)
  test(`the top of a link with limits stays put, saved to ${savedTo}`, async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    test.setTimeout(90_000);
    const widths = [320, 480, 640, 768, 1024, 1280, 1440, 1920];
    await interpreter(commands, { page, getByE2e, getByE2ePrefix })(
      ['the link has limits', savedTo],
      ...widths.map((width): ['the header fits at width', number, string] => [
        'the header fits at width',
        width,
        note,
      ]),
    );
  });
