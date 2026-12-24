import { readFile } from 'node:fs/promises';
import { expect, type Download } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

let saved: Download;

const commands = {
  'i open the report of a month with two expenses': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [
        { id: 'c1', name: 'Jedzenie', icon: 'utensils', color: '#aabbcc' },
      ],
      expenses: ['Lidl', 'Zabka'].map((merchant, i) => ({
        id: `e${i}`,
        merchant,
        paymentMethod: 'Karta',
        date: new Date().toISOString(),
        amount: 20,
        categoryId: 'c1',
        items: [],
      })),
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.reports());
  },
  'the month total and category count are shown': async ({ getByE2e }) => {
    await expect(getByE2e('reports:total')).toHaveText(/40,00/);
    await expect(getByE2e('reports:categories')).toHaveText('1');
  },
  'i download the CSV': async ({ page, getByE2e }) => {
    const download = page.waitForEvent('download');
    await getByE2e('reports:download-csv').click();
    saved = await download;
  },
  'the saved file lists both expenses': async () => {
    expect(saved.suggestedFilename()).toMatch(
      /^parka-raport-\d{4}-\d{2}\.csv$/,
    );
    const lines = (await readFile(await saved.path(), 'utf8')).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines.join('\n')).toContain('Lidl;Jedzenie;20.00;Zakup');
    expect(lines.join('\n')).toContain('Zabka;Jedzenie;20.00;Zakup');
  },
} satisfies CommandRegistry<Ctx>;

test.describe('report', () => {
  test('a user checks the month and takes it home as CSV', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open the report of a month with two expenses'],
      ['the month total and category count are shown'],
      ['i download the CSV'],
      ['the saved file lists both expenses'],
    );
  });
});
