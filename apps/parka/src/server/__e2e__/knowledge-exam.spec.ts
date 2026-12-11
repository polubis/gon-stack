import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER, APP_ROUTER } from '@/shared/router/routes';
import { topicPlay } from '@/modules/knowledge/__e2e__/locators';

/**
 * Exams against the real Supabase backend: a bad definition is refused with a
 * readable reason, a signed-in reader gets the rules on the first touch and the
 * result goes to the account, an anonymous visitor of a shared link is saved
 * under a device id, and the attempts limit holds on the server.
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
  return { status: response.status(), body: (await response.json()) as Json };
};

const QUESTIONS =
  'type: single\nquestion: 2+2?\n- [x] 4\n- [ ] 5\n---\ntype: text\nquestion: Capital of Poland?\nanswer: Warsaw';
const exam = (header: string) =>
  `\`\`\`exam\n${header}\n---\n${QUESTIONS}\n\`\`\``;
const VALID = exam('attempts: 2\nduration: 5\nquestion-time: 60');

const SESSION = 'a1'.repeat(24);

const solveFirstAttempt = async (page: Page) => {
  await page.getByText('1. 2+2?').click();
  await expect(
    page.getByRole('alertdialog', { name: 'To jest egzamin' }),
  ).toContainText('2 powtórzenia');
  await page.getByRole('button', { name: 'Zaczynam egzamin' }).click();
  await page.getByRole('radio', { name: '4' }).check();
  await page.getByRole('button', { name: 'Zatwierdź i dalej' }).click();
  await page.getByRole('textbox', { name: 'Odpowiedź 2' }).fill('Warsaw');
  await page.getByRole('button', { name: 'Zakończ egzamin' }).click();
  await expect(page.getByText('Wynik: 2/2')).toBeVisible();
};

test.describe('knowledge exams', () => {
  test.setTimeout(150_000);

  test('a reader takes an exam, a stranger takes it through a link, the server holds the limits', async ({
    page,
    browser,
    getByE2e,
    getByE2ePrefix,
  }, info) => {
    const baseURL = info.project.use.baseURL!;
    await registerAndConfirm(
      { page, getByE2e } as Ctx,
      `e2e-exam-${STAMP}@parka.test`,
      PASSWORD,
    );
    const owner = page.request;

    // A course with one lesson holding the exam reel.
    await send(owner, API_ROUTER.knowledgeDemo());
    const list = await send(owner, API_ROUTER.knowledge(), undefined, 'GET');
    const catalogId = list.body.data.catalogs[0].id as string;
    const topic = await send(owner, API_ROUTER.knowledgeTopics(), {
      catalogId,
      title: 'Egzamin e2e',
    });
    expect(topic.status).toBe(201);
    const topicId = topic.body.data.id as string;

    // A definition without its limits is refused and says which line is missing.
    const refused = await send(owner, API_ROUTER.knowledgeReels(), {
      topicId,
      body: exam('attempts: 2\nduration: 5'),
    });
    expect(refused.status).toBe(400);
    expect(refused.body.message).toContain('question-time:');
    const outOfRange = await send(owner, API_ROUTER.knowledgeReels(), {
      topicId,
      body: exam('attempts: 99\nduration: 5\nquestion-time: 60'),
    });
    expect(outOfRange.status).toBe(400);
    expect(outOfRange.body.message).toContain('attempts');

    const reel = await send(owner, API_ROUTER.knowledgeReels(), {
      topicId,
      body: VALID,
    });
    expect(reel.status).toBe(201);
    const reelId = reel.body.data.id as string;

    // Signed in: the rules on the first touch, the result goes to the account.
    await page.goto(APP_ROUTER.knowledge());
    await topicPlay(getByE2ePrefix, 'Egzamin e2e').click();
    await solveFirstAttempt(page);
    await expect(
      page.getByText('Wynik zapisany na Twoim koncie.'),
    ).toBeVisible();
    const mine = await send(owner, API_ROUTER.knowledgeExamAttempts(), {
      reelId,
      exam: 0,
      session: SESSION,
    });
    expect(mine.body.data).toMatchObject({
      attemptsUsed: 1,
      maxAttempts: 2,
      best: { score: 2, total: 2 },
    });

    // A link to the lesson; a stranger opens it without any session.
    const link = await send(owner, API_ROUTER.knowledgeShares(), {
      name: 'Egzamin',
      slug: `e2e-exam-${STAMP}`,
      password: { action: 'clear' },
      expiresAt: null,
      maxViews: null,
      topicIds: [topicId],
    });
    expect(link.status).toBe(201);
    const visitor = await browser.newContext({ baseURL });
    const view = await visitor.newPage();
    await view.goto(`/share/e2e-exam-${STAMP}/`);
    await view
      .getByRole('button', { name: 'Otwórz lekcję: Egzamin e2e' })
      .click();
    await solveFirstAttempt(view);
    await expect(
      view.getByText(
        'Wynik zapisany anonimowo, pod identyfikatorem tej przeglądarki.',
      ),
    ).toBeVisible();
    const deviceId = await view.evaluate(() =>
      window.localStorage.getItem('parka:exam-session'),
    );
    expect(deviceId).toMatch(/^[0-9a-f]{48}$/);

    // The same device keeps its attempts after a reload.
    await view.reload();
    await view.getByText('1. 2+2?').click();
    await expect(
      view.getByRole('alertdialog', { name: 'To jest egzamin' }),
    ).toContainText('wykorzystano: 1');

    // The server holds the limit: attempt 2 is saved, attempt 3 is refused.
    const anon = visitor.request;
    const result = (session: string) =>
      send(anon, API_ROUTER.knowledgeExamResults(), {
        reelId,
        exam: 0,
        session,
        slug: `e2e-exam-${STAMP}`,
        score: 1,
        total: 2,
        durationMs: 1000,
      });
    expect((await result(deviceId!)).body.data).toMatchObject({
      attempt: 2,
      savedTo: 'device',
    });
    const third = await result(deviceId!);
    expect(third.status).toBe(409);
    expect(third.body.type).toBe('attempts-exhausted');
    // Another device has its own attempts.
    expect((await result('b2'.repeat(24))).status).toBe(201);

    // A stranger cannot reach a reel that is not in a link, nor use a bad id.
    const outside = await send(anon, API_ROUTER.knowledgeExamResults(), {
      reelId,
      exam: 0,
      session: SESSION,
      score: 1,
      total: 2,
      durationMs: 1000,
    });
    expect(outside.status).toBe(404);
    const malformed = await send(anon, API_ROUTER.knowledgeExamResults(), {
      reelId,
      exam: 0,
      session: 'nope',
      slug: `e2e-exam-${STAMP}`,
      score: 1,
      total: 2,
      durationMs: 1000,
    });
    expect(malformed.status).toBe(400);
    expect(JSON.stringify(third.body)).not.toMatch(/user_id|@parka\.test/);
    await visitor.close();
  });
});
