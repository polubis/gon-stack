import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';
import { viewports } from '@/__e2e__/visual';

const { describe } = test;

const pages = ['/', '/polityka-prywatnosci/'];

type Motion = 'reduce' | 'no-preference';

// Everything on the page that is set up to move, or is moving right now.
const findMotion = (page: Page) =>
  page.evaluate(() => {
    const longest = (value: string) =>
      Math.max(...value.split(',').map((part) => parseFloat(part)));
    const name = (node: Element) =>
      `${node.tagName.toLowerCase()}.${node.getAttribute('class') ?? ''}`;
    const found = new Set<string>();

    for (const node of document.querySelectorAll('*')) {
      for (const pseudo of ['', '::before', '::after']) {
        const style = getComputedStyle(node, pseudo || null);

        if (longest(style.transitionDuration) > 0)
          found.add(`transition ${name(node)}${pseudo}`);
        if (
          style.animationName !== 'none' &&
          longest(style.animationDuration) > 0.001
        )
          found.add(`animation ${name(node)}${pseudo}`);
      }
    }

    // SVG (SMIL) animations ignore CSS.
    for (const node of document.querySelectorAll(
      'animate, animateTransform, animateMotion',
    ))
      found.add(`svg animation ${name(node.parentElement!)}`);

    if (getComputedStyle(document.documentElement).scrollBehavior !== 'auto')
      found.add('smooth scroll');

    return [...found];
  });

// Carousels scroll from JS, which no stylesheet shows: watch where slides are.
const slidePositions = (page: Page) =>
  page
    .locator('[aria-roledescription="slide"]')
    .evaluateAll((slides) =>
      slides.map((slide) => Math.round(slide.getBoundingClientRect().x)),
    );

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  // Clicks before hydration are lost.
  'i open the page': async ({ page }, path: string) => {
    await page.goto(path);
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  // Carousels set up after hydration and shift their slides into place once.
  // Positions read before that are not the ones the visitor is left with.
  'carousels should be laid out': async ({ page }) => {
    const tracks = page.locator('[data-slot="carousel-content"] > div');
    await expect(tracks).toHaveCount(2);

    for (const track of await tracks.all())
      await expect(track).toHaveAttribute('style', /translate3d/);
  },
  'nothing should be set to move': async ({ page }) =>
    expect(await findMotion(page)).toEqual([]),
  'carousels should stand still': async ({ page }) => {
    const carousels = page.locator('[aria-roledescription="carousel"]');
    await expect(carousels).toHaveCount(2);

    for (const carousel of await carousels.all()) {
      await carousel.scrollIntoViewIfNeeded();
      const before = await slidePositions(page);
      // Proving that nothing happens needs a real stretch of time.
      await page.waitForTimeout(1500);
      expect(await slidePositions(page)).toEqual(before);
    }
  },
  'carousels should scroll by themselves': async ({ page }) => {
    const carousels = page.locator('[aria-roledescription="carousel"]');
    await expect(carousels).toHaveCount(2);

    for (const carousel of await carousels.all()) {
      await carousel.scrollIntoViewIfNeeded();
      const before = await slidePositions(page);
      await expect.poll(() => slidePositions(page)).not.toEqual(before);
    }
  },
  'i switch motion': async ({ page }, reducedMotion: Motion) => {
    await page.emulateMedia({ reducedMotion });
    await expect
      .poll(() =>
        page.evaluate(
          () => matchMedia('(prefers-reduced-motion: reduce)').matches,
        ),
      )
      .toBe(reducedMotion === 'reduce');
  },
  'an arrow key should move slides at once': async ({ page }) => {
    const carousel = page.getByRole('region', {
      name: 'Lista opublikowanych artykułów',
    });
    await carousel.getByRole('link').first().focus();
    const before = await slidePositions(page);
    await page.keyboard.press('ArrowRight');
    // Two frames: an animated scroll would still be on its way.
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        ),
    );
    const moved = await slidePositions(page);
    expect(moved).not.toEqual(before);
    await page.waitForTimeout(500);
    expect(await slidePositions(page)).toEqual(moved);
  },
  'i open the mobile menu': ({ getByE2e }) =>
    getByE2e('home:menu-open').click(),
  'i close the mobile menu': ({ page }) => page.keyboard.press('Escape'),
  'i open the first question': ({ getByE2e }) =>
    getByE2e('home:faq-first-trigger').click(),
  'i open the plan list': async ({ page, getByE2e }) => {
    await getByE2e('home:plan-select').click();
    await expect(page.getByRole('listbox')).toBeVisible();
  },
  'i open cookie settings': async ({ page, getByE2e }) => {
    await getByE2e('cookies:reopen').click();
    await expect(page.getByRole('dialog')).toBeVisible();
  },
} satisfies CommandRegistry<Ctx>;

describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const path of pages) {
    test(`visitor sees a still page at ${path}`, async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['i open the page', path],
        ['nothing should be set to move'],
        ['i open cookie settings'],
        ['nothing should be set to move'],
      );
    });
  }

  test('visitor sees carousels that stay put', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i open the page', '/'],
      ['carousels should be laid out'],
      ['carousels should stand still'],
      ['an arrow key should move slides at once'],
    );
  });

  test('visitor changes the motion setting with the page open', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i open the page', '/'],
      ['carousels should be laid out'],
      ['carousels should stand still'],
      ['i switch motion', 'no-preference'],
      ['carousels should scroll by themselves'],
      ['i switch motion', 'reduce'],
      ['carousels should stand still'],
    );
  });

  test('visitor opens a question and the plan list without motion', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i open the page', '/'],
      ['i open the first question'],
      ['nothing should be set to move'],
      ['i open the plan list'],
      ['nothing should be set to move'],
    );
  });

  describe('mobile', () => {
    test.use({ viewport: viewports.mobile });

    test('visitor opens the menu without motion', async ({ e2e }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['i open the page', '/'],
        ['i open the mobile menu'],
        ['nothing should be set to move'],
        ['i close the mobile menu'],
        ['nothing should be set to move'],
      );
    });
  });
});

describe('normal motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('visitor sees carousels scrolling by themselves', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i open the page', '/'],
      ['carousels should scroll by themselves'],
    );
  });
});
