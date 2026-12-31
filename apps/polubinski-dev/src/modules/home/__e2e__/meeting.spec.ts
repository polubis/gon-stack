import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const meeting = (page: Page) =>
  page.getByRole('region', { name: 'Umów spotkanie', exact: true });

const rotationButton = (page: Page, action: 'Zatrzymaj' | 'Wznów') =>
  meeting(page).getByRole('button', { name: `${action} zmienianie opinii` });

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'some time passes': ({ page }, ms: number) => page.clock.runFor(ms),
  'i click': ({ page }, action: 'Zatrzymaj' | 'Wznów') =>
    rotationButton(page, action).click(),
  'i press on the button': async (
    { page },
    key: 'Enter' | 'Space',
    action: 'Zatrzymaj' | 'Wznów',
  ) => {
    await rotationButton(page, action).focus();
    await page.keyboard.press(key);
  },
  'the shown opinion should be by': ({ page }, author: string) =>
    expect(meeting(page).getByRole('figure')).toContainText(author),
  'there should be no pause button': ({ page }) =>
    expect(rotationButton(page, 'Zatrzymaj')).toBeHidden(),
} satisfies CommandRegistry<Ctx>;

describe('meeting testimonial rotation', () => {
  describe('with motion allowed', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('visitor pauses and resumes it with the mouse', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i click', 'Zatrzymaj'],
        ['some time passes', 11000],
        ['the shown opinion should be by', 'Anna Kowalska'],
        ['i click', 'Wznów'],
        ['some time passes', 5000],
        ['the shown opinion should be by', 'Piotr Nowak'],
      );
    });

    test('visitor pauses and resumes it with the keyboard', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['i press on the button', 'Enter', 'Zatrzymaj'],
        ['some time passes', 11000],
        ['the shown opinion should be by', 'Anna Kowalska'],
        ['i press on the button', 'Space', 'Wznów'],
        ['some time passes', 5000],
        ['the shown opinion should be by', 'Piotr Nowak'],
      );
    });
  });

  test('visitor asking for reduced motion sees no swapping', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['some time passes', 16000],
      ['the shown opinion should be by', 'Anna Kowalska'],
      ['there should be no pause button'],
    );
  });
});
