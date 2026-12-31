import { expect, type Page } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const AVATARS = '**/avatars/*.webp';

const opinionBy = (page: Page, author: string) =>
  page
    .getByRole('region', {
      name: 'Opinie osób, które osiągnęły swój cel z moją pomocą',
    })
    .getByRole('figure')
    .filter({ hasText: author });

const cspViolations: string[] = [];
const requestedHosts: string[] = [];
let heldScripts: (() => Promise<void>)[] = [];
let failAvatar: () => Promise<void>;

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'i watch for blocked images and outside requests': async ({ page }) => {
    cspViolations.length = 0;
    requestedHosts.length = 0;
    await page.exposeFunction('reportViolation', (violation: string) =>
      cspViolations.push(violation),
    );
    await page.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (event) => {
        if (event.effectiveDirective === 'img-src') {
          (
            window as unknown as { reportViolation: (uri: string) => void }
          ).reportViolation(event.blockedURI);
        }
      }),
    );
    page.on('request', (request) =>
      requestedHosts.push(new URL(request.url()).host),
    );
  },
  'im on the page': async ({ page }, path: string) => {
    const response = await page.goto(path);
    // Without the policy in place nothing below could ever be blocked.
    expect(response!.headers()['content-security-policy']).toContain(
      "img-src 'self' data:",
    );
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'every image should load': async ({ page }) => {
    // Lazy ones too, also those far off in the carousel.
    const broken = await page.evaluate(async () => {
      const images = [...document.images];
      for (const image of images) image.loading = 'eager';
      const results = await Promise.all(
        images.map((image) =>
          image.decode().then(
            () => null,
            () => image.src,
          ),
        ),
      );
      return results.filter(Boolean);
    });
    expect(broken).toEqual([]);
    expect(cspViolations).toEqual([]);
  },
  'the photo should be our own file, 96px wide': async (
    { page },
    author: string,
  ) => {
    const photo = opinionBy(page, author).getByRole('img', { name: author });
    await expect(photo).toHaveAttribute('src', /^\/avatars\/\w+\.webp$/);
    await expect(photo).toHaveJSProperty('naturalWidth', 96);
  },
  'nothing should be asked from other sites': ({ page }) =>
    expect(
      requestedHosts.filter((host) => host !== new URL(page.url()).host),
    ).toEqual([]),
  'initials should stand in for the photo of': async (
    { page },
    author: string,
  ) => {
    const opinion = opinionBy(page, author);
    await opinion.scrollIntoViewIfNeeded();
    await expect(opinion.getByText(author[0]!, { exact: true })).toBeVisible();
    await expect(opinion.getByRole('img')).toHaveCount(0);
  },
  'avatar files stop loading': async ({ page }) => {
    await page.route(AVATARS, (route) => route.abort());
  },
  'the avatar file is slow to fail': async ({ page }) => {
    let fail = () => {};
    const failed = new Promise<void>((resolve) => (fail = resolve));
    failAvatar = async () => fail();
    await page.route(AVATARS, async (route) => {
      await failed;
      await route.abort();
    });
  },
  'failing it should not move the author name': async (
    { page },
    author: string,
  ) => {
    const name = opinionBy(page, author).locator('cite');
    await name.scrollIntoViewIfNeeded();
    const before = await name.boundingBox();
    await failAvatar();
    await expect(opinionBy(page, author).getByRole('img')).toHaveCount(0);
    expect(await name.boundingBox()).toEqual(before);
  },
  'scripts are slow to arrive': async ({ page }) => {
    heldScripts = [];
    await page.route('**/_astro/*.js', (route) => {
      heldScripts.push(() => route.continue());
    });
  },
  'the photo fails before the page is interactive': async (
    { page },
    author: string,
  ) => {
    await page.goto('/', { waitUntil: 'commit' });
    const photo = opinionBy(page, author).getByRole('img');
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveJSProperty('complete', true);
    await expect(photo).toHaveJSProperty('naturalWidth', 0);
    await page.unroute('**/_astro/*.js');
    await Promise.all(heldScripts.map((release) => release()));
  },
} satisfies CommandRegistry<Ctx>;

describe('testimonial avatars', () => {
  test('visitor sees photos served by this site only', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i watch for blocked images and outside requests'],
      ['im on the page', '/'],
      ['every image should load'],
      ['the photo should be our own file, 96px wide', 'Anna Kowalska'],
      ['initials should stand in for the photo of', 'Ewa Wiśniewska'],
      ['nothing should be asked from other sites'],
    );
  });

  test('no image is blocked on the privacy policy', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['i watch for blocked images and outside requests'],
      ['im on the page', '/polityka-prywatnosci/'],
      ['every image should load'],
    );
  });

  test('visitor sees initials when a photo fails to load', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['avatar files stop loading'],
      ['im on the page', '/'],
      ['initials should stand in for the photo of', 'Anna Kowalska'],
    );
  });

  test('visitor sees no jump when a photo fails', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['the avatar file is slow to fail'],
      ['im on the page', '/'],
      ['failing it should not move the author name', 'Anna Kowalska'],
    );
  });

  test('visitor sees initials for a photo that failed early', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['avatar files stop loading'],
      ['scripts are slow to arrive'],
      ['the photo fails before the page is interactive', 'Anna Kowalska'],
      ['initials should stand in for the photo of', 'Anna Kowalska'],
    );
  });
});
