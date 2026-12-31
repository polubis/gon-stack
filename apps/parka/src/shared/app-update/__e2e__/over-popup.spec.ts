import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * The update notice stays above the dictation and calculator popups, and the
 * popups stay above the icon search popover (VYB-1471).
 */

/** Speech recognition that hears one word as soon as it starts. */
const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  class Recognition {
    onresult: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start() {
      setTimeout(() =>
        this.onresult?.({ results: [[{ transcript: 'kawa' }]] }),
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

const open = async (page: Page, path: string) => {
  await installBackend(page, {
    categories: [],
    expenses: [],
    limits: [],
    recurring: [],
  });
  await page.route('**/version.json', (route) =>
    route.fulfill({ json: { version: 'newer-deploy' } }),
  );
  await page.goto(path);
  await page.waitForLoadState('networkidle');
};

const commands = {
  'i open the calculator of a new expense': async ({ page }) => {
    await open(page, APP_ROUTER.newExpense());
    await page.getByRole('button', { name: 'Kalkulator: Kwota' }).click();
  },
  'i open dictation in the expense icon search': async ({ page, getByE2e }) => {
    await open(page, `${APP_ROUTER.categories()}new/`);
    await getByE2e('categories:form-icons').click();
    await getByE2e('dictation:start:Szukaj ikony').click();
  },
  'i open dictation in the task icon search': async ({ page, getByE2e }) => {
    await page.route(
      (url) => url.pathname === '/api/time/',
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 200,
            data: {
              categories: [],
              priorities: [],
              statuses: [],
              tasks: [],
              backlog: [],
              templates: [],
            },
          }),
        }),
    );
    await open(page, `${APP_ROUTER.time()}?modal=category-new`);
    await getByE2e('time:form-icons').click();
    await getByE2e('dictation:start:Szukaj ikony').click();
  },
  // A trial click fails while something covers its target.
  'the reload button of the notice can be clicked': async ({ getByE2e }) => {
    await getByE2e('app-update:refresh').click({ trial: true });
  },
  'i dismiss the update notice': async ({ getByE2e }) => {
    await getByE2e('app-update:dismiss').click();
    await expect(getByE2e('app-update:banner')).toHaveCount(0);
  },
  'i type a number in the calculator and click Wstaw': async ({ getByE2e }) => {
    await getByE2e('calculator:key:7').click();
    await getByE2e('calculator:insert').click();
  },
  'the amount holds the number': async ({ getByE2e }) => {
    await expect(getByE2e('expense-form:amount')).toHaveValue('7');
  },
  'i click Wstaw': async ({ getByE2e }) => {
    await getByE2e('dictation:insert').click();
  },
  'the expense icon search holds the word': async ({ getByE2e }) => {
    await expect(getByE2e('categories:form-icon-search')).toHaveValue('kawa');
  },
  'the task icon search holds the word': async ({ getByE2e }) => {
    await expect(getByE2e('time:form-icon-search')).toHaveValue('kawa');
  },
} satisfies CommandRegistry<Ctx>;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(fakeSpeech);
  await signInAsTestUser(page);
});

test.describe('update notice over a popup', () => {
  test('it is clickable over the calculator', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the calculator of a new expense'],
      ['the reload button of the notice can be clicked'],
      ['i dismiss the update notice'],
      ['i type a number in the calculator and click Wstaw'],
      ['the amount holds the number'],
    );
  });

  test('it is clickable over dictation in the expense icon search', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open dictation in the expense icon search'],
      ['the reload button of the notice can be clicked'],
      ['i click Wstaw'],
      ['the expense icon search holds the word'],
    );
  });

  test('dismissing it keeps dictation in the task icon search', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open dictation in the task icon search'],
      ['the reload button of the notice can be clicked'],
      ['i dismiss the update notice'],
      ['i click Wstaw'],
      ['the task icon search holds the word'],
    );
  });
});
