import { expect, type APIResponse } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { API_ROUTER } from '@/shared/router/routes';
import { pdfText } from '../application/shared/__tests__/pdf-text';

/** The PDF export as the built Worker serves it, over a real Supabase. */

const RUN = Date.now();
const PASSWORD = 'secret123';
const MERCHANT = 'Żabka Łódź – zażółć gęślą jaźń';
const PDF_URL = API_ROUTER.exportPdf({ tz: 'Europe/Warsaw' });

const signUp = (ctx: Ctx, who: string) =>
  registerAndConfirm(ctx, `e2e-pdf-${who}-${RUN}@parka.test`, PASSWORD);

let answer: APIResponse;

const pdf = async () => {
  expect(answer.status()).toBe(200);
  expect(answer.headers()).toMatchObject({
    'content-type': 'application/pdf',
    'content-disposition': 'attachment; filename="parka-dane.pdf"',
    'cache-control': 'private, no-store',
  });
  return pdfText(await answer.body());
};

const commands = {
  'a visitor who is not signed in asks for the pdf': async ({ page }) => {
    answer = await page.request.get(PDF_URL);
  },
  'the server refuses with 401': async () => {
    expect(answer.status()).toBe(401);
    expect(answer.headers()['content-type']).toBe('application/json');
  },
  'a user with one expense asks for the pdf': async (ctx) => {
    const { page } = ctx;
    await signUp(ctx, 'owner');
    const category = await page.request.post(API_ROUTER.categories(), {
      data: {
        id: `pdf-cat-${RUN}`,
        name: 'Spożywcze',
        icon: 'cart',
        color: 'green',
      },
    });
    expect(await category.json()).toMatchObject({ code: 201 });
    const saved = await page.request.post(API_ROUTER.expenses(), {
      data: {
        id: `pdf-${RUN}`,
        merchant: MERCHANT,
        date: '2025-04-02T12:00:00.000Z',
        amount: 12.5,
        categoryId: `pdf-cat-${RUN}`,
        paymentMethod: 'Karta',
        isBill: false,
        source: 'manual',
        items: [],
      },
    });
    expect(await saved.json()).toMatchObject({ code: 201 });
    answer = await page.request.get(PDF_URL);
  },
  'the pdf holds that expense with its Polish letters': async () => {
    const text = await pdf();
    expect(text).toContain(MERCHANT);
    expect(text).toContain('Suma: 12.50 zł');
  },
  'another user asks for the pdf': async (ctx) => {
    const { page } = ctx;
    await page.context().clearCookies();
    await signUp(ctx, 'other');
    answer = await page.request.get(PDF_URL);
  },
  'their pdf holds nothing of the first user': async () => {
    const text = await pdf();
    expect(text).toContain('Liczba wydatków: 0');
    expect(text).not.toContain(MERCHANT);
  },
  'the user asks with an unknown time zone': async ({ page }) => {
    answer = await page.request.get(API_ROUTER.exportPdf({ tz: 'Mars/Base' }));
  },
  'the server refuses with 400': async () => {
    expect(answer.status()).toBe(400);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('PDF export endpoint', () => {
  test('only a signed-in user gets their own expenses', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['a visitor who is not signed in asks for the pdf'],
      ['the server refuses with 401'],
      ['a user with one expense asks for the pdf'],
      ['the pdf holds that expense with its Polish letters'],
      ['another user asks for the pdf'],
      ['their pdf holds nothing of the first user'],
      ['the user asks with an unknown time zone'],
      ['the server refuses with 400'],
    );
  });
});
