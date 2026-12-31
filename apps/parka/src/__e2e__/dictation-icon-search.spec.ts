import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * The icon search lives in a popover: the dictation popup opened from it must
 * stay above that popover (VYB-1471).
 */

/** Speech recognition that hears one long sentence as soon as it starts. */
const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  class Recognition {
    onresult: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start() {
      setTimeout(() =>
        this.onresult?.({ results: [[{ transcript: 'kawa '.repeat(30) }]] }),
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

const commands = {
  'i open the new expense category form': async ({ page }) => {
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(`${APP_ROUTER.categories()}new/`);
  },
  'i open the new task category form': async ({ page }) => {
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
    await page.goto(`${APP_ROUTER.time()}?modal=category-new`);
  },
  'i dictate into the expense icon search': async ({ getByE2e }) => {
    await getByE2e('categories:form-icons').click();
    await getByE2e('dictation:start:Szukaj ikony').click();
  },
  'i dictate into the task icon search': async ({ getByE2e }) => {
    await getByE2e('time:form-icons').click();
    await getByE2e('dictation:start:Szukaj ikony').click();
  },
  // A click fails while something covers its target.
  'i click the preview and then Wstaw': async ({ getByE2e }) => {
    await getByE2e('dictation:preview').click();
    await getByE2e('dictation:insert').click();
  },
  'the expense icon search holds the cut text': async ({ getByE2e }) => {
    await expect(getByE2e('categories:form-icon-search')).toHaveValue(/^kawa /);
  },
  'the task icon search holds the cut text': async ({ getByE2e }) => {
    await expect(getByE2e('time:form-icon-search')).toHaveValue(/^kawa /);
  },
  'i see that the text was cut': async ({ getByE2e }) => {
    await expect(getByE2e('dictation:limit')).toContainText(
      'Limit znaków w polu „Szukaj ikony”: 100.',
    );
  },
} satisfies CommandRegistry<Ctx>;

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(fakeSpeech);
  await signInAsTestUser(page);
});

test('dictated text is inserted into the expense icon search', async ({
  e2e,
}) => {
  await interpreter(commands, e2e)(
    ['i open the new expense category form'],
    ['i dictate into the expense icon search'],
    ['i click the preview and then Wstaw'],
    ['the expense icon search holds the cut text'],
    ['i see that the text was cut'],
  );
});

test('dictated text is inserted into the task icon search', async ({ e2e }) => {
  await interpreter(commands, e2e)(
    ['i open the new task category form'],
    ['i dictate into the task icon search'],
    ['i click the preview and then Wstaw'],
    ['the task icon search holds the cut text'],
    ['i see that the text was cut'],
  );
});
