import { readFile } from 'node:fs/promises';
import { expect, type Download } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

let saved: Download;

const commands = {
  'i open the data export with one expense': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [
        { id: 'c1', name: 'Jedzenie', icon: 'utensils', color: '#aabbcc' },
      ],
      expenses: [
        {
          id: 'e1',
          merchant: 'Lidl',
          paymentMethod: 'Karta',
          date: new Date().toISOString(),
          amount: 20,
          categoryId: 'c1',
        },
      ],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.dataExport());
    await expect(page.getByRole('radio', { name: /csv/i })).toBeVisible();
  },
  'i pick the pdf format': async ({ getByE2e }) => {
    await getByE2e('data-export:format:pdf').check();
  },
  'the picked format card is highlighted and the other is not': async ({
    getByE2e,
  }) => {
    const shadow = (f: 'csv' | 'pdf') =>
      getByE2e(`data-export:format:${f}`).evaluate(
        (el) => getComputedStyle(el.closest('label')!).boxShadow,
      );
    expect(await shadow('pdf')).toContain('rgb');
    expect(await shadow('csv')).not.toBe(await shadow('pdf'));
  },
  'every format control is at least 24 by 24 pixels': async ({ getByE2e }) => {
    for (const f of ['csv', 'pdf'] as const) {
      const box = await getByE2e(`data-export:format:${f}`).boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(24);
      expect(box!.height).toBeGreaterThanOrEqual(24);
    }
  },
  'the server answers the pdf export': async ({ page }) => {
    await page.route('**/api/data-export/pdf/**', (route) =>
      route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.7 e2e' }),
    );
  },
  'the saved file is the pdf and the page confirms it': async ({
    getByE2e,
  }) => {
    expect(saved.suggestedFilename()).toBe('parka-dane.pdf');
    expect(await readFile(await saved.path(), 'utf8')).toBe('%PDF-1.7 e2e');
    await expect(getByE2e('data-export:done')).toHaveText(
      'Plik został pobrany.',
    );
  },
  'i export the file': async ({ page, getByE2e }) => {
    const download = page.waitForEvent('download');
    await getByE2e('data-export:run').click();
    saved = await download;
  },
  'the saved file holds the expense and the page confirms it': async ({
    getByE2e,
  }) => {
    expect(saved.suggestedFilename()).toBe('parka-dane.csv');
    expect(await readFile(await saved.path(), 'utf8')).toContain(
      'Lidl;Jedzenie;20.00;Karta',
    );
    await expect(getByE2e('data-export:done')).toHaveText(
      'Plik został pobrany.',
    );
  },
} satisfies CommandRegistry<Ctx>;

test.describe('data export', () => {
  test('a user sees which format is picked and can hit the controls', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i open the data export with one expense'],
      ['i pick the pdf format'],
      ['the picked format card is highlighted and the other is not'],
      ['every format control is at least 24 by 24 pixels'],
    );
  });

  test('a user takes their expenses home as PDF', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the data export with one expense'],
      ['the server answers the pdf export'],
      ['i pick the pdf format'],
      ['i export the file'],
      ['the saved file is the pdf and the page confirms it'],
    );
  });

  test('a user takes their expenses home as CSV', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the data export with one expense'],
      ['i export the file'],
      ['the saved file holds the expense and the page confirms it'],
    );
  });
});
