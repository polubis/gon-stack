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
  'the link holds lessons': async ({ page }, count: number) => {
    const topics = [...LESSONS, lesson('t-3', 'Indeksy')].slice(0, count);
    await page.route(`**${API_ROUTER.shareOpen()}`, (route) =>
      route.fulfill({
        json: {
          code: 200,
          data: {
            name: 'Kurs dla zespołu',
            expiresAt: null,
            remainingViews: null,
            catalogs: [{ id: 'c-1', name: 'SQL', description: '', topics }],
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
