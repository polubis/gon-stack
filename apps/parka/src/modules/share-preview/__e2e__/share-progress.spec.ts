import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';

/**
 * Finishing reels through a share link against the real Supabase backend: an
 * anonymous visitor keeps the marks under the device id, a signed-in one in the
 * account, and the owner's marks are the progress of the app itself.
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

/** Opens the shared lesson and marks its first reel. */
const finishFirstReel = async (page: Page, title: string) => {
  await page.getByRole('button', { name: `Otwórz lekcję: ${title}` }).click();
  const mark = page.getByRole('button', { name: 'Rolka przeczytana' });
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'PUT' && r.url().includes('/progress/'),
  );
  await mark.click();
  expect((await saved).status()).toBe(200);
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Zamknij' }).click();
};

test.describe('finished reels in a shared link', () => {
  test.setTimeout(150_000);

  test('the marks survive a reload for a stranger, the owner sees own marks in the app', async ({
    page,
    browser,
    getByE2e,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      `e2e-share-progress-${STAMP}@parka.test`,
      PASSWORD,
    );
    const owner = page.request;

    await send(owner, API_ROUTER.knowledgeDemo());
    const list = await send(owner, API_ROUTER.knowledge(), undefined, 'GET');
    const [topic] = list.data.topics as Json[];
    const slug = `e2e-progress-${STAMP}`;
    const created = await send(owner, API_ROUTER.knowledgeShares(), {
      name: 'Postęp',
      slug,
      password: { action: 'clear' },
      expiresAt: null,
      maxViews: null,
      catalogIds: [],
      topicIds: [topic!.id],
      reelIds: [],
    });
    expect(created.code).toBe(201);

    const context = await browser.newContext({ baseURL });
    const view = await context.newPage();
    await view.goto(`/share/${slug}/`);
    const summary = view.getByRole('region', { name: 'Twój postęp' });
    await expect(summary).toContainText(/Ukończone rolki\s*0 z/);
    await expect(summary).toContainText('dla tej przeglądarki');
    await finishFirstReel(view, topic!.title as string);
    await view.reload();
    await expect(summary).toContainText(/Ukończone rolki\s*1 z/);

    // The rest of the lesson at once, from the list, by keyboard alone.
    const more = view.getByRole('button', { name: `Więcej: ${topic!.title}` });
    await more.focus();
    await view.keyboard.press('Enter');
    const complete = view.getByRole('menuitem', {
      name: `Oznacz jako przeczytane wszystkie rolki lekcji: ${topic!.title}`,
    });
    await expect(complete).toBeFocused();
    await expect(view.getByRole('menuitem')).toHaveCount(1);
    const reels = topic!.reelCount as number;
    let saved = 0;
    view.on('response', (r) => {
      if (r.request().method() === 'PUT' && r.url().includes('/progress/'))
        saved += r.status() === 200 ? 1 : 0;
    });
    await view.keyboard.press('Enter');
    await expect(more).toHaveCount(0);
    await expect(
      view.getByRole('button', { name: `Otwórz lekcję: ${topic!.title}` }),
    ).toBeFocused();
    const all = new RegExp(`Ukończone rolki\\s*${reels} z`);
    await expect(summary).toContainText(all);
    // One save per reel that was left, one after another.
    await expect.poll(() => saved).toBe(reels - 1);
    await view.reload();
    await expect(summary).toContainText(all);
    await expect(more).toHaveCount(0);
    await context.close();

    // The owner opens the same link: saved to the account, seen by the app.
    await page.goto(`/share/${slug}/`);
    const mine = page.getByRole('region', { name: 'Twój postęp' });
    await expect(mine).toContainText('na Twoim koncie');
    await expect(mine).toContainText(/Ukończone rolki\s*0 z/);
    await finishFirstReel(page, topic!.title as string);
    const read = await send(
      owner,
      API_ROUTER.knowledgeTopicById(topic!.id as string),
      undefined,
      'GET',
    );
    expect((read.data.reels as Json[])[0]!.done).toBe(true);
  });
});
