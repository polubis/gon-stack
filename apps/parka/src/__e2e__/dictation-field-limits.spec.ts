import { expect, type Locator } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * Every dictatable field stops at a limit and a cut dictation says so
 * (VYB-1468), against the real Supabase backend.
 */

const EMAIL = `e2e-limits-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';

/** Speech recognition that hears one very long sentence as soon as it starts. */
const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  class Recognition {
    onresult: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start() {
      setTimeout(() =>
        this.onresult?.({ results: [[{ transcript: 'mleko '.repeat(50) }]] }),
      );
    }
    stop() {
      this.onend?.();
    }
    abort() {}
  }
  w.SpeechRecognition = Recognition;
  w.webkitSpeechRecognition = Recognition;
};

const dictate = async (
  { getByE2e }: Ctx,
  input: Locator,
  label: string,
  limit: number,
) => {
  await getByE2e(`dictation:start:${label}`).click();
  await getByE2e('dictation:insert').click();
  // The cut drops a trailing space.
  await expect(input).toHaveValue('mleko '.repeat(50).slice(0, limit).trim());
  await expect(getByE2e('dictation:limit')).toContainText(
    `Limit znaków w polu „${label}”: ${limit}.`,
  );
  // Each field raises its own notice: close it before the next one.
  await getByE2e('dictation:limit').getByRole('button').click();
  await expect(getByE2e('dictation:limit')).toBeHidden();
};

const commands = {
  'i register and open the new expense form': async (ctx) => {
    await ctx.page.addInitScript(fakeSpeech);
    await registerAndConfirm(ctx, EMAIL, PASSWORD);
    await ctx.page.goto(APP_ROUTER.newExpense());
  },

  'dictated shop and payment method stop at 100 characters': async (ctx) => {
    await dictate(ctx, ctx.getByE2e('expense-form:merchant'), 'Sklep', 100);
    await dictate(
      ctx,
      ctx.getByE2e('expense-form:method'),
      'Metoda płatności',
      100,
    );
  },

  'a dictated product name stops at 200 characters': async (ctx) => {
    await ctx.getByE2e('expense-form:add-product').click();
    await dictate(
      ctx,
      ctx.getByE2ePrefix('expense-form:product-name:'),
      'Nazwa produktu',
      200,
    );
  },

  'a dictated profile name stops at 100 characters': async (ctx) => {
    await ctx.page.goto(`${APP_ROUTER.finance()}?modal=profile`);
    await dictate(
      ctx,
      ctx.getByE2e('settings:profile-name'),
      'Imię i nazwisko',
      100,
    );
  },

  'the task search takes 100 characters': async ({ page, getByE2e }) => {
    await page.goto(APP_ROUTER.time());
    await getByE2e('time:filters-open').first().click();
    await expect(getByE2e('time:filter-query')).toHaveAttribute(
      'maxlength',
      '100',
    );
  },
} satisfies CommandRegistry<Ctx>;

test('dictation stops at field limits', async ({
  page,
  getByE2e,
  getByE2ePrefix,
}) => {
  const run = interpreter(commands, { page, getByE2e, getByE2ePrefix });
  await run(
    ['i register and open the new expense form'],
    ['dictated shop and payment method stop at 100 characters'],
    ['a dictated product name stops at 200 characters'],
    ['a dictated profile name stops at 100 characters'],
    ['the task search takes 100 characters'],
  );
});
