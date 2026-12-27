import { expect, type Page } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import type { E2eId } from '@/__e2e__/selectors';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * Native Back while dictating closes only the dictation popup, never the modal
 * under it (VYB-1076). Recorded as evidence (video kept under test-results/).
 */

const DAY = '2026-10-20';
const PHONE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36';

test.use({
  viewport: { width: 412, height: 915 },
  isMobile: true,
  hasTouch: true,
  userAgent: PHONE_UA,
  video: { mode: 'on', size: { width: 412, height: 915 } },
});

const fakeSpeech = () => {
  const w = window as unknown as Record<string, unknown>;
  class Recognition {
    lang = '';
    continuous = false;
    interimResults = false;
    onresult: ((e: unknown) => void) | null = null;
    onerror: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    start() {}
    stop() {
      this.onend?.();
    }
    abort() {}
  }
  w.SpeechRecognition = Recognition;
  w.webkitSpeechRecognition = Recognition;
};

const stubTime = (page: Page) =>
  page.route(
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

const openForm = async (
  page: Page,
  getByE2e: (id: E2eId) => ReturnType<Page['locator']>,
) => {
  await page.addInitScript(fakeSpeech);
  await signInAsTestUser(page);
  await stubTime(page);
  await page.goto(`${APP_ROUTER.time()}?date=${DAY}`);
  await getByE2e('time:empty-add').click();
  await getByE2e('time:task-name').fill('Raport');
};

test('Back closes only the dictation of the description field', async ({
  page,
  getByE2e,
}) => {
  await openForm(page, getByE2e);

  await getByE2e('dictation:start:Opis').click();
  await expect(getByE2e('dictation:preview')).toBeVisible();
  await page.waitForTimeout(800);
  await page.goBack();

  await expect(getByE2e('dictation:preview')).toBeHidden();
  await expect(getByE2e('time:task-name')).toHaveValue('Raport');
  await page.waitForTimeout(800);
});

test('Back closes only the dictation of the fullscreen description editor', async ({
  page,
  getByE2e,
}) => {
  await openForm(page, getByE2e);
  await getByE2e('time:description-expand').click();
  await expect(getByE2e('time:description-editor')).toBeVisible();

  await getByE2e('dictation:start:Opis w pełnym ekranie').click();
  await expect(getByE2e('dictation:preview')).toBeVisible();
  await page.waitForTimeout(800);
  await page.goBack();

  await expect(getByE2e('dictation:preview')).toBeHidden();
  await expect(getByE2e('time:description-editor')).toBeVisible();
  await page.waitForTimeout(800);
  await page.goBack();
  await expect(getByE2e('time:description-editor')).toBeHidden();
  await expect(getByE2e('time:task-name')).toHaveValue('Raport');
  await page.waitForTimeout(800);
});

test('Back closes only the dictation of the task name input', async ({
  page,
  getByE2e,
}) => {
  await openForm(page, getByE2e);

  await getByE2e('dictation:start:Nazwa').click();
  await expect(getByE2e('dictation:preview')).toBeVisible();
  await page.waitForTimeout(800);
  await page.goBack();

  await expect(getByE2e('dictation:preview')).toBeHidden();
  await expect(getByE2e('time:task-name')).toHaveValue('Raport');
  await page.waitForTimeout(800);
});
