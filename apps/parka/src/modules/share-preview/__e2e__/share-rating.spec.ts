import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * Rating reels of a share link against the real Supabase backend: one rating per
 * reel, kept for an anonymous device and for a signed-in account.
 */

const STAMP = Date.now();
const PASSWORD = 'secret123';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Bodies are read loosely on purpose: each assertion names the field it checks.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

const send = async (
  request: APIRequestContext,
  path: string,
  data?: unknown,
  method: 'POST' | 'GET' = 'POST',
) => {
  const response = await request.fetch(path, {
    method,
    headers: JSON_HEADERS,
    data,
  });
  return (await response.json()) as Json;
};

/** Picks a reaction for the reel on screen and waits until it is saved. */
const rate = async (page: Page, label: string) => {
  await page.getByRole('button', { name: /Oceń rolkę|Zmień ocenę/ }).click();
  const picker = page.getByRole('dialog', { name: 'Ocena rolki' });
  await picker.getByRole('button', { name: `Ocena: ${label}` }).click();
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().includes('/rating/'),
  );
  await picker.getByRole('button', { name: 'Wyślij ocenę' }).click();
  expect((await saved).status()).toBe(200);
  await expect(picker).toBeHidden();
};

const rated = (page: Page, label: string) =>
  page.getByRole('button', { name: `Twoja ocena: ${label}. Zmień` });

test.describe('rating a reel in a shared link', () => {
  test.setTimeout(150_000);

  test('a stranger and a signed-in reader keep one rating each, and can change it', async ({
    page,
    browser,
    getByE2e,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      `e2e-share-rating-${STAMP}@parka.test`,
      PASSWORD,
    );
    const owner = page.request;

    await send(owner, API_ROUTER.knowledgeDemo());
    const list = await send(owner, API_ROUTER.knowledge(), undefined, 'GET');
    const [topic] = list.data.topics as Json[];
    const slug = `e2e-rating-${STAMP}`;
    const created = await send(owner, API_ROUTER.knowledgeShares(), {
      name: 'Oceny',
      slug,
      password: { action: 'clear' },
      expiresAt: null,
      maxViews: null,
      catalogIds: [],
      topicIds: [topic!.id],
      reelIds: [],
    });
    expect(created.code).toBe(201);
    const open = `Otwórz lekcję: ${topic!.title as string}`;

    const context = await browser.newContext({ baseURL });
    const view = await context.newPage();
    await view.goto(`/share/${slug}/`);
    await view.getByRole('button', { name: open }).click();
    await rate(view, 'Dobra');
    await expect(rated(view, 'Dobra')).toBeVisible();
    // A reload restores the player with the rating; changing replaces it.
    await view.reload();
    await expect(rated(view, 'Dobra')).toBeVisible();
    await rate(view, 'Świetna');
    await view.reload();
    await expect(rated(view, 'Świetna')).toBeVisible();
    // Like its neighbours in the header the button has no surface of its own,
    // and it stays on the narrowest supported screen.
    await view.setViewportSize({ width: 320, height: 640 });
    await expect(rated(view, 'Świetna')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    );
    await expect(rated(view, 'Świetna')).toBeInViewport({ ratio: 1 });
    await context.close();

    await page.goto(`/share/${slug}/`);
    await page.getByRole('button', { name: open }).click();
    await expect(
      page.getByRole('button', { name: 'Oceń rolkę' }),
    ).toBeVisible();
    await rate(page, 'Niezła');
    await page.reload();
    await expect(rated(page, 'Niezła')).toBeVisible();
  });
});
