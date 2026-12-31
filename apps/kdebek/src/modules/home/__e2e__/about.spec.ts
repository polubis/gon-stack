import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { copy } from '@/modules/home/presentation/copy';

const { describe } = test;

const START = new Date('2026-06-01T10:00:00.000Z');

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  // Installed before the page loads, so the autoplay interval is controllable.
  'i control the time': ({ page }) => page.clock.install({ time: START }),
  'im on the home page': async ({ page }) => {
    await page.goto('/');
  },
  'time stands still': ({ page }) =>
    page.clock.pauseAt(new Date(START.getTime() + 2000)),
  'seconds pass': ({ page }, seconds: number) =>
    page.clock.runFor(seconds * 1000),

  // Keyboard, not click: a pointer over the gallery pauses it on its own.
  'i press the slideshow button': ({ getByE2e }) =>
    getByE2e('home:about-gallery-toggle').press('Enter'),
  'i point at the gallery': ({ getByE2e }) =>
    getByE2e('home:about-gallery').hover(),
  'i move the pointer away': ({ page }) => page.mouse.move(0, 0),
  'i look at the numbers': ({ getByE2e }) =>
    getByE2e('home:stats').scrollIntoViewIfNeeded(),

  'the gallery should show slide': ({ getByE2e }, slide: number) =>
    expect(getByE2e('home:about-gallery-status')).toHaveText(
      `Slajd ${slide} z 4`,
    ),
  'only the picture of the slide should be announced': async (
    { getByE2e },
    slide: number,
  ) => {
    const pictures = getByE2e('home:about-gallery').getByRole('img');
    await expect(pictures).toHaveCount(1);
    await expect(pictures).toHaveAccessibleName(
      copy.aboutGallery.slides[slide - 1]!,
    );
  },
  'the number should still wait at zero': ({ getByE2e }) =>
    expect(
      getByE2e('home:stats').getByText('0+', { exact: true }).first(),
    ).toBeAttached(),
  'the slideshow button should offer to': ({ getByE2e }, name: string) =>
    expect(getByE2e('home:about-gallery-toggle')).toHaveAccessibleName(name),
  'the number should be shown': ({ getByE2e }, value: string) =>
    expect(
      getByE2e('home:stats').getByText(value, { exact: true }).first(),
    ).toBeVisible(),
} satisfies CommandRegistry<Ctx>;

describe('home about section', () => {
  test('gallery advances on its own and starts over', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i control the time'],
      ['im on the home page'],
      ['time stands still'],
      ['the gallery should show slide', 1],
      ['seconds pass', 5],
      ['the gallery should show slide', 2],
      ['seconds pass', 15],
      ['the gallery should show slide', 1],
    );
  });

  test('screen readers get only the picture on screen', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i control the time'],
      ['im on the home page'],
      ['time stands still'],
      ['only the picture of the slide should be announced', 1],
      ['seconds pass', 5],
      ['only the picture of the slide should be announced', 2],
    );
  });

  test('visitor pauses and resumes the slideshow', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i control the time'],
      ['im on the home page'],
      ['time stands still'],
      ['i press the slideshow button'],
      ['the slideshow button should offer to', 'Wznów pokaz slajdów'],
      ['seconds pass', 15],
      ['the gallery should show slide', 1],
      ['i press the slideshow button'],
      ['the slideshow button should offer to', 'Wstrzymaj pokaz slajdów'],
      ['seconds pass', 5],
      ['the gallery should show slide', 2],
    );
  });

  test('slideshow waits while visitor points at it', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i control the time'],
      ['im on the home page'],
      ['time stands still'],
      ['i point at the gallery'],
      ['seconds pass', 15],
      ['the gallery should show slide', 1],
      ['i move the pointer away'],
      ['seconds pass', 5],
      ['the gallery should show slide', 2],
    );
  });

  test('shows final numbers without counting when motion is reduced', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the home page'],
      ['i look at the numbers'],
      ['the number should be shown', '1000+'],
      ['the number should be shown', '3000+'],
      ['the number should be shown', '5.0/5'],
      ['the number should be shown', '10+'],
    );
  });

  describe('with motion allowed', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('numbers count up once visitor reaches them', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['the number should still wait at zero'],
        ['i look at the numbers'],
        ['the number should be shown', '1000+'],
        ['the number should be shown', '5.0/5'],
      );
    });
  });
});
