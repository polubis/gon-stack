import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const carousels = {
  opinions: {
    name: 'Opinie uczestników konsultacji',
    subject: 'przewijanie opinii',
  },
  articles: {
    name: 'Lista opublikowanych artykułów',
    subject: 'przewijanie artykułów',
  },
};

type Carousel = keyof typeof carousels;
type Action = 'Zatrzymaj' | 'Wznów';

const region = (page: Page, carousel: Carousel) =>
  page.getByRole('region', { name: carousels[carousel].name });

const button = (page: Page, action: Action, carousel: Carousel) =>
  page.getByRole('button', {
    name: `${action} ${carousels[carousel].subject}`,
  });

const slidePositions = (page: Page, carousel: Carousel) =>
  region(page, carousel)
    .locator('[aria-roledescription="slide"]')
    .evaluateAll((slides) =>
      slides.map((slide) => Math.round(slide.getBoundingClientRect().x)),
    );

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the home page': async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
    // Carousels set up after hydration and shift their slides into place once.
    for (const carousel of Object.keys(carousels) as Carousel[])
      await expect(
        region(page, carousel).locator('[data-slot="carousel-content"] > div'),
      ).toHaveAttribute('style', /translate3d/);
  },
  'i click': ({ page }, action: Action, carousel: Carousel) =>
    button(page, action, carousel).click(),
  'i press on the button': async (
    { page },
    key: 'Enter' | 'Space',
    action: Action,
    carousel: Carousel,
  ) => {
    await button(page, action, carousel).focus();
    await page.keyboard.press(key);
  },
  'i drag a slide': async ({ page }, carousel: Carousel) => {
    await region(page, carousel).scrollIntoViewIfNeeded();
    const box = (await region(page, carousel).boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.6, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, y, { steps: 8 });
    await page.mouse.up();
    // A released drag glides on for a moment before the slides rest.
    await expect
      .poll(async () => {
        const before = await slidePositions(page, carousel);
        await page.waitForTimeout(300);
        return (await slidePositions(page, carousel)).join() === before.join();
      })
      .toBe(true);
  },
  // Embla reacts to focus which came from the Tab key only.
  'i tab to a slide': async ({ page }) => {
    await page.getByRole('link', { name: 'Zobacz wszystko' }).focus();
    await page.keyboard.press('Tab');
  },
  'i scroll away and back': async ({ page }, carousel: Carousel) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(region(page, carousel)).not.toBeInViewport();
    await region(page, carousel).scrollIntoViewIfNeeded();
  },
  'i resize the window': ({ page }) =>
    page.setViewportSize({ width: 900, height: 700 }),
  'it should scroll by itself': async ({ page }, carousel: Carousel) => {
    await region(page, carousel).scrollIntoViewIfNeeded();
    const before = await slidePositions(page, carousel);
    await expect.poll(() => slidePositions(page, carousel)).not.toEqual(before);
  },
  'it should stand still': async ({ page }, carousel: Carousel) => {
    await region(page, carousel).scrollIntoViewIfNeeded();
    const before = await slidePositions(page, carousel);
    // Longer than the delay auto scroll waits before it starts moving.
    await page.waitForTimeout(2000);
    expect(await slidePositions(page, carousel)).toEqual(before);
  },
  'the button should offer': ({ page }, action: Action, carousel: Carousel) =>
    expect(button(page, action, carousel)).toBeVisible(),
  'there should be no pause button': async ({ page }, carousel: Carousel) => {
    await expect(button(page, 'Zatrzymaj', carousel)).toBeHidden();
    await expect(button(page, 'Wznów', carousel)).toBeHidden();
  },
} satisfies CommandRegistry<Ctx>;

for (const carousel of Object.keys(carousels) as Carousel[]) {
  describe(`${carousel} carousel`, () => {
    describe('with motion allowed', () => {
      test.use({ contextOptions: { reducedMotion: 'no-preference' } });

      test('visitor pauses and resumes it with the mouse', async ({ e2e }) => {
        await interpreter(commands, e2e)(
          ['i have already declined optional cookies'],
          ['im on the home page'],
          ['it should scroll by itself', carousel],
          ['i click', 'Zatrzymaj', carousel],
          ['it should stand still', carousel],
          ['i scroll away and back', carousel],
          ['it should stand still', carousel],
          ['i resize the window'],
          ['it should stand still', carousel],
          ['i click', 'Wznów', carousel],
          ['it should scroll by itself', carousel],
        );
      });

      test('visitor pauses and resumes it with the keyboard', async ({
        e2e,
      }) => {
        await interpreter(commands, e2e)(
          ['i have already declined optional cookies'],
          ['im on the home page'],
          ['it should scroll by itself', carousel],
          ['i press on the button', 'Enter', 'Zatrzymaj', carousel],
          ['it should stand still', carousel],
          ['i press on the button', 'Space', 'Wznów', carousel],
          ['it should scroll by itself', carousel],
        );
      });

      test('visitor stops it by dragging a slide', async ({ e2e }) => {
        await interpreter(commands, e2e)(
          ['i have already declined optional cookies'],
          ['im on the home page'],
          ['it should scroll by itself', carousel],
          ['i drag a slide', carousel],
          ['the button should offer', 'Wznów', carousel],
          ['it should stand still', carousel],
          ['i scroll away and back', carousel],
          ['it should stand still', carousel],
          ['i click', 'Wznów', carousel],
          ['it should scroll by itself', carousel],
        );
      });

      // Opinions hold nothing which takes focus.
      if (carousel === 'articles') {
        test('visitor stops it by tabbing to a slide', async ({ e2e }) => {
          await interpreter(commands, e2e)(
            ['i have already declined optional cookies'],
            ['im on the home page'],
            ['it should scroll by itself', carousel],
            ['i tab to a slide'],
            ['the button should offer', 'Wznów', carousel],
            ['it should stand still', carousel],
            ['i scroll away and back', carousel],
            ['it should stand still', carousel],
            ['i press on the button', 'Enter', 'Wznów', carousel],
            ['it should scroll by itself', carousel],
          );
        });
      }
    });

    test('visitor asking for reduced motion gets no pause', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the home page'],
        ['it should stand still', carousel],
        ['there should be no pause button', carousel],
        ['i drag a slide', carousel],
        ['it should stand still', carousel],
        ['there should be no pause button', carousel],
      );
    });
  });
}
