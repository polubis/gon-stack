import { expect } from '@playwright/test';
import { test } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { installBackend } from './fake-backend';

/** Calculator inside a number field (VYB-1246): open, compute, confirm, value lands in the field. */

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

test.use({ video: { mode: 'on', size: { width: 1280, height: 720 } } });

test('amount field takes the result of a calculation', async ({
  page,
  getByE2e,
}) => {
  await signInAsTestUser(page);
  await installBackend(page, {
    categories: [FOOD],
    expenses: [],
    limits: [],
    recurring: [],
  });
  await page.goto(APP_ROUTER.newExpense());
  await page.waitForLoadState('networkidle');

  await page.getByRole('button', { name: 'Kalkulator: Kwota' }).click();
  await expect(page.getByRole('dialog', { name: /Kalkulator/ })).toBeVisible();
  await expect(getByE2e('calculator:expression')).not.toBeFocused();
  await page.waitForTimeout(1200);
  await getByE2e('calculator:expression').click();
  await page.keyboard.type('7*3');
  await expect(getByE2e('calculator:expression')).toHaveValue('');
  await page.waitForTimeout(1200);
  for (const key of ['1', '2', ',', '5', '×', '3', '+', '4']) {
    await getByE2e(`calculator:key:${key}`).click();
    await page.waitForTimeout(250);
  }
  await expect(getByE2e('calculator:result')).toHaveText('= 41,5');
  await page.waitForTimeout(800);
  await getByE2e('calculator:insert').click();

  await expect(page.getByRole('dialog', { name: /Kalkulator/ })).toHaveCount(0);
  await expect(getByE2e('expense-form:amount')).toHaveValue('41.5');
  await page.waitForTimeout(800);
});
