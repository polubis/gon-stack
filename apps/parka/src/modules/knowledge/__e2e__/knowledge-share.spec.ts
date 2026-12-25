import {
  expect,
  type APIRequestContext,
  type Browser,
  type Page,
} from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';

/**
 * Sharing against the real Supabase backend: the owner builds a link in the
 * knowledge module, a visitor without any session opens it on the public
 * preview page, and the API is attacked the way a stranger would.
 */

const STAMP = Date.now();
const PASSWORD = 'secret123';
const SHARE_PASSWORD = 'correct horse battery';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Bodies are read loosely on purpose: each assertion names the field it checks.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

/** Astro's CSRF check wants a JSON content type even on a body-less DELETE. */
const send = async (
  request: APIRequestContext,
  method: 'POST' | 'PUT' | 'DELETE' | 'GET',
  path: string,
  data?: unknown,
) => {
  const response = await request.fetch(path, {
    method,
    headers: JSON_HEADERS,
    data,
  });
  return { status: response.status(), body: (await response.json()) as Json };
};

const open = (request: APIRequestContext, slug: string, password?: string) =>
  send(request, 'POST', API_ROUTER.shareOpen(), { slug, password });

/** What a stranger has: no cookies, no session. */
const stranger = async (browser: Browser, baseURL: string) => {
  const context = await browser.newContext({ baseURL });
  return { context, request: context.request, page: await context.newPage() };
};

type Course = {
  catalogId: string;
  topics: { id: string; reels: string[] }[];
};

/** Loads the demo course and reads its first catalog with the lessons and reels. */
const demoCourse = async (page: Page): Promise<Course> => {
  await send(page.request, 'POST', API_ROUTER.knowledgeDemo());
  const list = await send(page.request, 'GET', API_ROUTER.knowledge());
  const catalogId = list.body.data.catalogs[0].id as string;
  const topics = (list.body.data.topics as Json[]).filter(
    (t) => t.catalogId === catalogId,
  );
  const withReels = await Promise.all(
    topics.map(async (t) => {
      const read = await send(
        page.request,
        'GET',
        API_ROUTER.knowledgeTopicById(t.id),
      );
      return {
        id: t.id as string,
        reels: (read.body.data.reels as Json[]).map((r) => r.id as string),
      };
    }),
  );
  return { catalogId, topics: withReels };
};

const share = (over: Json = {}) => ({
  name: 'e2e link',
  password: { action: 'clear' },
  expiresAt: null,
  maxViews: null,
  catalogIds: [],
  topicIds: [],
  reelIds: [],
  ...over,
});

const ownerEmail = `e2e-share-owner-${STAMP}@parka.test`;
const otherEmail = `e2e-share-other-${STAMP}@parka.test`;

const commands = {
  'i register and load the demo course': async (ctx) => {
    await registerAndConfirm(ctx, ownerEmail, PASSWORD);
    await ctx.page.goto(APP_ROUTER.knowledge());
    await ctx.getByE2e('knowledge:empty-demo').click();
    await expect(ctx.getByE2e('knowledge:list')).toBeVisible();
  },

  'i open the shared links from the add menu': async ({ page, getByE2e }) => {
    await getByE2e('knowledge:add-trigger').click();
    await expect(getByE2e('knowledge:add-menu')).toBeVisible();
    await page.getByRole('menuitem', { name: 'Udostępnione' }).click();
    await expect(getByE2e('knowledge:shares-dialog')).toBeVisible();
    await expect(getByE2e('knowledge:shares-empty')).toBeVisible();
  },

  'i build a link with a lesson, a password and both limits': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await getByE2e('knowledge:shares-add').click();
    await expect(getByE2e('knowledge:share-dialog')).toBeVisible();
    // Nothing is picked until the owner does it.
    for (const box of await getByE2ePrefix('knowledge:share-pick:').all())
      await expect(box).not.toBeChecked();

    await getByE2e('knowledge:share-name').fill('Kurs dla zespołu');
    await getByE2e('knowledge:share-slug').fill(`e2e-${STAMP}`);
    await getByE2e('knowledge:share-password').fill(SHARE_PASSWORD);
    await getByE2e('knowledge:share-limit-time').click();
    await getByE2e('knowledge:share-limit-views').click();
    await getByE2e('knowledge:share-max-views').fill('3');

    await getByE2ePrefix('knowledge:share-expand:').first().click();
    const lesson = getByE2ePrefix('knowledge:share-pick:').nth(1);
    await lesson.check();
    await expect(lesson).toBeChecked();
    await expect(
      getByE2ePrefix('knowledge:share-pick:').first(),
    ).not.toBeChecked();

    await getByE2e('knowledge:share-save').click();
    await expect(getByE2e('knowledge:share-dialog')).toBeHidden();
    await expect(getByE2ePrefix('knowledge:share:').first()).toContainText(
      'Kurs dla zespołu',
    );
    await expect(getByE2ePrefix('knowledge:share:').first()).toContainText(
      `/share/e2e-${STAMP}/`,
    );
    await expect(page.getByText('0/3 wejść')).toBeVisible();
  },

  'a stranger opens the link, passes the password and reads the lesson':
    async ({ page, getByE2e }) => {
      const base = new URL(page.url()).origin;
      const visitor = await stranger(page.context().browser()!, base);
      const view = visitor.page;
      const response = await view.goto(`/share/e2e-${STAMP}/`);

      // The shell is static and private: nothing shared is in the HTML.
      expect(response?.headers()['x-robots-tag']).toContain('noindex');
      await expect(view.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /noindex/,
      );
      expect(await response?.text()).not.toContain('Kurs dla zespołu');

      await expect(
        view.getByRole('heading', { name: 'Ten link jest chroniony' }),
      ).toBeVisible();
      await getByE2e('share-preview:password', view).fill('wrong-password-1');
      await view.getByRole('button', { name: 'Otwórz' }).click();
      await expect(view.getByText('Nieprawidłowe hasło.')).toBeVisible();
      await getByE2e('share-preview:password', view).fill(SHARE_PASSWORD);
      await view.getByRole('button', { name: 'Otwórz' }).click();
      await expect(
        view.getByRole('heading', { level: 1, name: 'Kurs dla zespołu' }),
      ).toBeVisible();
      await expect(view.getByText(/Pozostało wejść: 2/)).toBeVisible();
      await expect(view.getByText(/Dostęp do/)).toBeVisible();
      // No app shell for a visitor.
      await expect(view.getByRole('navigation')).toHaveCount(0);
      await visitor.context.close();
    },

  'the owner sees the view counted, then deletes the link': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    // The open list lives in the URL: a reload brings it back.
    await page.reload();
    await expect(getByE2e('knowledge:shares-dialog')).toBeVisible();
    await expect(page.getByText('1/3 wejść')).toBeVisible();
    await getByE2ePrefix('knowledge:share-edit:').first().click();
    await expect(getByE2e('knowledge:share-dialog')).toBeVisible();
    await expect(getByE2e('knowledge:share-name')).toHaveValue(
      'Kurs dla zespołu',
    );
    await getByE2e('knowledge:share-delete').click();
    await getByE2e('knowledge:delete-confirm').click();
    await expect(getByE2e('knowledge:share-dialog')).toBeHidden();
    await expect(getByE2e('knowledge:shares-empty')).toBeVisible();
  },

  'the deleted link stops working at once': async ({ page }) => {
    const visitor = await stranger(
      page.context().browser()!,
      new URL(page.url()).origin,
    );
    await visitor.page.goto(`/share/e2e-${STAMP}/`);
    await expect(
      visitor.page.getByRole('heading', { name: 'Nie znaleziono linku' }),
    ).toBeVisible();
    await visitor.context.close();
  },
} satisfies CommandRegistry<Ctx>;

test.describe('knowledge sharing: the journey', () => {
  test.setTimeout(150_000);

  test('an owner shares a lesson with a password and limits, a stranger reads it, the owner deletes it', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i register and load the demo course'],
      ['i open the shared links from the add menu'],
      ['i build a link with a lesson, a password and both limits'],
      ['a stranger opens the link, passes the password and reads the lesson'],
      ['the owner sees the view counted, then deletes the link'],
      ['the deleted link stops working at once'],
    );
  });
});

test.describe('knowledge sharing: editing a link and reading it as reels', () => {
  test.setTimeout(150_000);

  test('an edit keeps the address, the visitor reads the shared lessons in the reel player and cannot reach others', async ({
    page,
    browser,
    getByE2e,
    getByE2ePrefix,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    const slug = `e2e-edit-${STAMP}`;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      ownerEmail.replace('owner', 'edit'),
      PASSWORD,
    );
    const course = await demoCourse(page);
    const [first, second, third] = course.topics;
    const created = await send(
      page.request,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        name: 'Do edycji',
        slug,
        topicIds: [first!.id],
        reelIds: [second!.reels[1]],
      }),
    );
    expect(created.status).toBe(201);

    // The owner edits: a new name, the address left empty.
    await page.goto(APP_ROUTER.knowledge());
    await getByE2e('knowledge:add-trigger').click();
    await page.getByRole('menuitem', { name: 'Udostępnione' }).click();
    await getByE2ePrefix('knowledge:share-edit:').first().click();
    await expect(getByE2e('knowledge:share-dialog')).toBeVisible();
    // What is shared is visible at once: the catalog and the lesson with the single reel are open.
    await expect(
      getByE2e(`knowledge:share-pick:${second!.reels[1]}`),
    ).toBeChecked();
    await expect(
      getByE2e(`knowledge:share-pick:${second!.reels[0]}`),
    ).not.toBeChecked();
    await getByE2e('knowledge:share-name').fill('Po edycji');
    await getByE2e('knowledge:share-slug').fill('');
    await getByE2e('knowledge:share-save').click();
    await expect(getByE2e('knowledge:share-dialog')).toBeHidden();
    await expect(getByE2ePrefix('knowledge:share:').first()).toContainText(
      'Po edycji',
    );
    await page.reload();
    await expect(getByE2ePrefix('knowledge:share:').first()).toContainText(
      `/share/${slug}/`,
    );

    // The visitor reads it as reels.
    const visitor = await stranger(browser, baseURL);
    const view = visitor.page;
    const apiCalls: string[] = [];
    view.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (pathname.startsWith('/api/')) apiCalls.push(pathname);
    });
    await view.goto(`/share/${slug}/`);
    await expect(
      view.getByRole('heading', { level: 1, name: 'Po edycji' }),
    ).toBeVisible();
    await getByE2e(`share-preview:open:${first!.id}`, view).click();
    const player = getByE2e('knowledge:reel-viewer', view);
    await expect(player).toBeVisible();
    await expect(getByE2e('knowledge:viewer-status', view)).toHaveText(
      `Rolka 1 z ${first!.reels.length}`,
    );
    await expect(getByE2e('knowledge:viewer-reset', view)).toHaveCount(0);
    await view.keyboard.press('ArrowRight');
    await expect(getByE2e('knowledge:viewer-status', view)).toHaveText(
      `Rolka 2 z ${first!.reels.length}`,
    );
    // Back closes the player, a reload brings it back.
    await view.reload();
    await expect(player).toBeVisible();
    await view.goBack();
    await expect(player).toBeHidden();

    // A lesson that is not in the link opens nothing, even when the address asks for it.
    await view.goto(
      `/share/${slug}/?modal=${encodeURIComponent('knowledge:reel-viewer?topic=' + third!.id)}`,
    );
    await expect(
      view.getByRole('heading', { level: 1, name: 'Po edycji' }),
    ).toBeVisible();
    await expect(getByE2e('knowledge:reel-viewer', view)).toHaveCount(0);
    // Nothing of the owner API: the link, the visitor's own marks and ratings.
    expect(new Set(apiCalls)).toEqual(
      new Set([
        API_ROUTER.shareOpen(),
        API_ROUTER.shareProgress(),
        API_ROUTER.shareRating(),
      ]),
    );
    await visitor.context.close();
  });
});

test.describe('knowledge sharing: the API against a stranger', () => {
  test.setTimeout(150_000);

  test('only what was picked is readable, only through the right password, within the limits', async ({
    page,
    browser,
    getByE2e,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      ownerEmail.replace('owner', 'api'),
      PASSWORD,
    );
    const owner = page.request;
    const course = await demoCourse(page);
    const [first, second] = course.topics;
    expect(second).toBeDefined();
    const { context, request: anon } = await stranger(browser, baseURL);
    const slug = (name: string) => `e2e-${name}-${STAMP}`;

    // Selection: one lesson of the catalog and one reel of another lesson.
    const created = await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        slug: slug('tree'),
        topicIds: [first!.id],
        reelIds: [second!.reels[0]],
      }),
    );
    expect(created.status).toBe(201);
    const text = JSON.stringify(created.body);
    expect(text).not.toMatch(/password_hash|"hash|\$2[aby]\$/i);

    const shared = await open(anon, slug('tree'));
    expect(shared.status).toBe(200);
    const catalogs = shared.body.data.catalogs as Json[];
    const lessons = catalogs.flatMap((c) => c.topics as Json[]);
    expect(lessons.map((l) => l.id).sort((a, b) => a.localeCompare(b))).toEqual(
      [first!.id, second!.id].sort(),
    );
    const ofSecond = lessons.find((l) => l.id === second!.id)!;
    expect((ofSecond.reels as Json[]).map((r) => r.id)).toEqual([
      second!.reels[0],
    ]);
    const ofFirst = lessons.find((l) => l.id === first!.id)!;
    expect((ofFirst.reels as Json[]).length).toBe(first!.reels.length);
    expect(JSON.stringify(shared.body)).not.toMatch(
      /"(userId|user_id|owner|email)"|@parka\.test/i,
    );

    // Unknown, malformed and probing addresses all look alike.
    for (const bad of ['no-such-link', 'x', '../etc/passwd', 'a'.repeat(200)]) {
      const result = await open(anon, bad);
      expect([400, 404]).toContain(result.status);
      expect(JSON.stringify(result.body)).not.toContain('catalogs');
    }
    expect((await send(anon, 'POST', API_ROUTER.shareOpen(), {})).status).toBe(
      400,
    );

    // Password: nothing without it, nothing with a wrong one, lock after five failures.
    await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        slug: slug('pass'),
        password: { action: 'set', value: SHARE_PASSWORD },
        catalogIds: [course.catalogId],
      }),
    );
    const without = await open(anon, slug('pass'));
    expect(without.status).toBe(401);
    expect(JSON.stringify(without.body)).not.toContain('catalogs');
    const wrong = await open(anon, slug('pass'), 'not the password');
    expect(wrong.status).toBe(403);
    expect(JSON.stringify(wrong.body)).not.toContain('catalogs');
    expect((await open(anon, slug('pass'), SHARE_PASSWORD)).status).toBe(200);
    for (let i = 0; i < 4; i++) await open(anon, slug('pass'), `wrong-${i}`);
    const fifth = await open(anon, slug('pass'), 'wrong-4');
    expect(fifth.status).toBe(403);
    const locked = await open(anon, slug('pass'), SHARE_PASSWORD);
    expect(locked.status).toBe(429);
    expect(locked.body.retryAfter).toBeGreaterThan(0);
    expect(JSON.stringify(locked.body)).not.toContain('catalogs');

    // View limit.
    await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        slug: slug('views'),
        maxViews: 2,
        catalogIds: [course.catalogId],
      }),
    );
    expect((await open(anon, slug('views'))).status).toBe(200);
    expect((await open(anon, slug('views'))).body.data.remainingViews).toBe(0);
    const spent = await open(anon, slug('views'));
    expect(spent.status).toBe(410);
    expect(spent.body.reason).toBe('exhausted');

    // Time limit, together with a view limit: whichever ends first wins.
    await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        slug: slug('time'),
        maxViews: 100,
        expiresAt: new Date(Date.now() + 3000).toISOString(),
        catalogIds: [course.catalogId],
      }),
    );
    expect((await open(anon, slug('time'))).status).toBe(200);
    await page.waitForTimeout(3500);
    const gone = await open(anon, slug('time'));
    expect(gone.status).toBe(410);
    expect(gone.body.reason).toBe('expired');

    // The past is not a valid expiry, an empty pick is refused.
    const past = await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({
        slug: slug('past'),
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
        catalogIds: [course.catalogId],
      }),
    );
    expect(past.status).toBe(400);
    expect(
      (
        await send(
          owner,
          'POST',
          API_ROUTER.knowledgeShares(),
          share({ slug: slug('empty') }),
        )
      ).status,
    ).toBe(400);

    // Taken address.
    const dupe = await send(
      owner,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({ slug: slug('tree'), catalogIds: [course.catalogId] }),
    );
    expect(dupe.status).toBe(409);

    // Owner endpoints are closed to a stranger.
    const list = await send(anon, 'GET', API_ROUTER.knowledgeShares());
    expect(list.status).toBe(401);
    const id = created.body.data.id as string;
    expect(
      (
        await send(
          anon,
          'PUT',
          API_ROUTER.knowledgeShareById(id),
          share({ catalogIds: [course.catalogId] }),
        )
      ).status,
    ).toBe(401);
    expect(
      (await send(anon, 'DELETE', API_ROUTER.knowledgeShareById(id))).status,
    ).toBe(401);
    expect(
      (
        await send(
          anon,
          'POST',
          API_ROUTER.knowledgeShares(),
          share({ slug: slug('anon'), catalogIds: [course.catalogId] }),
        )
      ).status,
    ).toBe(401);

    // The owner list never carries a password or its hash.
    const mine = await send(owner, 'GET', API_ROUTER.knowledgeShares());
    expect(mine.status).toBe(200);
    expect(JSON.stringify(mine.body)).not.toMatch(
      /hash|\$2[aby]\$|correct horse/i,
    );
    const protectedRow = (mine.body.data.shares as Json[]).find(
      (s) => s.slug === slug('pass'),
    );
    expect(protectedRow?.hasPassword).toBe(true);

    // Editing keeps, then drops, the password.
    const pid = protectedRow!.id as string;
    await send(
      owner,
      'PUT',
      API_ROUTER.knowledgeShareById(pid),
      share({
        slug: slug('pass'),
        password: { action: 'keep' },
        catalogIds: [course.catalogId],
      }),
    );
    // Keeping the password keeps its lock too: an edit is no way round it.
    expect((await open(anon, slug('pass'))).status).toBe(429);
    await send(
      owner,
      'PUT',
      API_ROUTER.knowledgeShareById(pid),
      share({
        slug: slug('pass'),
        password: { action: 'clear' },
        catalogIds: [course.catalogId],
      }),
    );
    expect((await open(anon, slug('pass'))).status).toBe(200);

    // Deleting a lesson drops it from the link; deleting the link closes it.
    await send(owner, 'DELETE', API_ROUTER.knowledgeTopicById(first!.id));
    const after = await open(anon, slug('tree'));
    const remaining = (after.body.data.catalogs as Json[]).flatMap(
      (c) => c.topics as Json[],
    );
    expect(remaining.map((l) => l.id)).toEqual([second!.id]);
    expect(
      (await send(owner, 'DELETE', API_ROUTER.knowledgeShareById(id))).status,
    ).toBe(200);
    expect((await open(anon, slug('tree'))).status).toBe(404);

    await context.close();
  });

  test('another account cannot read, change, delete or share what is not its own', async ({
    page,
    browser,
    getByE2e,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      ownerEmail.replace('owner', 'victim'),
      PASSWORD,
    );
    const victim = await demoCourse(page);
    const link = await send(
      page.request,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({ slug: `e2e-victim-${STAMP}`, catalogIds: [victim.catalogId] }),
    );
    expect(link.status).toBe(201);
    const id = link.body.data.id as string;

    const attacker = await browser.newContext({ baseURL });
    const tab = await attacker.newPage();
    await registerAndConfirm(
      {
        page: tab,
        getByE2e: (id) => getByE2e(id, tab),
      } as Ctx,
      otherEmail,
      PASSWORD,
    );

    const seen = await send(
      attacker.request,
      'GET',
      API_ROUTER.knowledgeShares(),
    );
    expect(seen.body.data.shares).toEqual([]);
    const edit = await send(
      attacker.request,
      'PUT',
      API_ROUTER.knowledgeShareById(id),
      share({ name: 'hijacked', catalogIds: [victim.catalogId] }),
    );
    expect([400, 404]).toContain(edit.status);
    expect(
      (
        await send(
          attacker.request,
          'DELETE',
          API_ROUTER.knowledgeShareById(id),
        )
      ).status,
    ).toBe(404);
    const steal = await send(
      attacker.request,
      'POST',
      API_ROUTER.knowledgeShares(),
      share({ slug: `e2e-steal-${STAMP}`, catalogIds: [victim.catalogId] }),
    );
    expect(steal.status).toBe(400);
    expect((await open(attacker.request, `e2e-steal-${STAMP}`)).status).toBe(
      404,
    );

    // The victim's link is intact.
    expect((await open(attacker.request, `e2e-victim-${STAMP}`)).status).toBe(
      200,
    );
    const intact = await send(
      page.request,
      'GET',
      API_ROUTER.knowledgeShares(),
    );
    expect(intact.body.data.shares[0].name).toBe('e2e link');
    await attacker.close();
  });

  test('the preview page is a static, noindex shell that never renders shared data on the server', async ({
    request,
  }) => {
    for (const path of [
      '/share/',
      '/share/anything-here/',
      '/share/anything-here',
    ]) {
      const response = await request.get(path);
      expect(response.status()).toBe(200);
      expect(response.headers()['x-robots-tag']).toMatch(/noindex/);
      const html = await response.text();
      expect(html).toMatch(/<meta name="robots" content="noindex/);
      expect(html).not.toMatch(/content="index, follow"/);
    }
    expect((await request.get('/share/a/b/c/')).status()).toBe(404);
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).not.toContain('/share/');
  });
});
