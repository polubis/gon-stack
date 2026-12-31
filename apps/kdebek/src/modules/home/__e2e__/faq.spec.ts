import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { copy } from '@/modules/home/presentation/copy';

const { describe } = test;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': ({ page }) => page.goto('/'),
  'i follow a link to the answer': ({ page }, id: string) =>
    page.goto(`/#faq-${id}`),

  'every question should be answered': async ({ getByE2e }) => {
    const faq = getByE2e('home:faq');
    await expect(faq.getByRole('heading', { level: 3 })).toHaveText(
      copy.faq.items.map((item) => item.question),
    );
    for (const { answer } of copy.faq.items) {
      await expect(faq.getByText(answer)).toBeVisible();
    }
  },
  'the question should be on screen': ({ getByE2e }, question: string) =>
    expect(
      getByE2e('home:faq').getByRole('heading', { name: question }),
    ).toBeInViewport(),
} satisfies CommandRegistry<Ctx>;

describe('home frequent questions', () => {
  test('answers every question without any clicking', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['every question should be answered'],
    );
  });

  test('a single question can be shared as a link', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i follow a link to the answer', 'preparation'],
      ['the question should be on screen', 'Jak przygotować się do wizyty?'],
    );
  });
});
