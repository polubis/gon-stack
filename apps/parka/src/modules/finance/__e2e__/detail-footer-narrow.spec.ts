import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { APP_ROUTER } from '@/shared/router/routes';
import { todayDay } from '@/shared/period/period';
import { installBackend, type Seed } from './fake-backend';

const FOOD = { id: 'cat-1', name: 'Spożywcze', icon: 'cart', color: '#0f7a4f' };

const SEED: Seed = {
  categories: [FOOD],
  expenses: [
    {
      id: 'e-1',
      merchant: 'Sklep o bardzo długiej nazwie',
      date: `${todayDay()}T10:00:00.000Z`,
      amount: 20,
      categoryId: FOOD.id,
      paymentMethod: 'Karta',
      isBill: false,
      source: 'manual',
      items: [],
    },
  ],
  limits: [],
  recurring: [],
};

const commands = {
  'i open an expense on a 320 px screen': async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await signInAsTestUser(page);
    await installBackend(page, SEED);
    await page.goto(APP_ROUTER.finance());
    await page.getByText('Sklep o bardzo').first().click();
  },
  'every action of the popup fits inside it': async ({ page }) => {
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const frame = (await dialog.boundingBox())!;
    for (const name of ['Usuń', 'Anuluj', 'Edytuj']) {
      const box = (await dialog
        .getByRole(name === 'Edytuj' ? 'link' : 'button', { name })
        .boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(frame.x);
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
    }
  },
} satisfies CommandRegistry<Ctx>;

test.describe('expense popup on a narrow screen', () => {
  test('delete, cancel and edit stay reachable', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i open an expense on a 320 px screen'],
      ['every action of the popup fits inside it'],
    );
  });
});
