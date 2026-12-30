import { expect } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * Dictation writes from code, past the browser's own `maxLength` guard: the
 * task name must stop at its limit and the user must be told (VYB-1444).
 */

/** Speech recognition that hears one long sentence as soon as it starts. */
const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  class Recognition {
    onresult: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start() {
      setTimeout(() =>
        this.onresult?.({ results: [[{ transcript: 'mleko '.repeat(40) }]] }),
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

test('dictation stops at the task name limit and says so', async ({
  page,
  getByE2e,
}) => {
  await page.addInitScript(fakeSpeech);
  await signInAsTestUser(page);
  await page.route(
    (url) => url.pathname === '/api/time/',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          data: {
            categories: [
              {
                id: 'work',
                name: 'Praca',
                icon: 'briefcase',
                color: '#2563eb',
              },
            ],
            priorities: [{ id: 'medium', name: 'Średni', value: 5 }],
            statuses: [{ id: 'in_progress', name: 'W trakcie' }],
            tasks: [],
            backlog: [],
            templates: [],
          },
        }),
      }),
  );
  await page.goto(`${APP_ROUTER.time()}?date=2026-10-20`);
  await getByE2e('time:empty-add').click();
  const name = getByE2e('time:task-name');

  await getByE2e('dictation:start:Nazwa').click();
  await getByE2e('dictation:insert').click();

  await expect(name).toHaveValue(/^(mleko ){26}mlek$/);
  await expect(getByE2e('dictation:limit')).toContainText(
    'Limit znaków w polu „Nazwa”: 160.',
  );
});
