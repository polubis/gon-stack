import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { seedDeclinedConsent } from '@/__e2e__/cookie-consent';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const SITE = 'https://masazysta-olsztyn.pl';

const commands = {
  'i have already declined optional cookies': ({ page }) =>
    seedDeclinedConsent(page),
  'im on the page': ({ page }, path: string) => page.goto(path),

  'the page should be titled': ({ page }, title: string) =>
    expect(page).toHaveTitle(title),
  'the page should be in polish': ({ page }) =>
    expect(page.locator('html')).toHaveAttribute('lang', 'pl'),
  'the canonical address should be': ({ page }, path: string) =>
    expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${SITE}${path}`,
    ),
  'shared links should preview the page': async ({ page }, path: string) => {
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      `${SITE}${path}`,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `${SITE}/og.webp`,
    );
  },
  'search engines should read the business details': async ({ page }) => {
    const raw = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    const types = JSON.parse(raw ?? '{}')['@graph'].flatMap(
      (node: { '@type': string | string[] }) => node['@type'],
    );
    expect(types).toEqual(
      expect.arrayContaining(['LocalBusiness', 'Person', 'WebSite', 'Service']),
    );
  },
  'the file should be served with': async (
    { page },
    path: string,
    content: string,
  ) => {
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain(content);
  },
} satisfies CommandRegistry<Ctx>;

const pages = [
  ['/', 'Masaż Leczniczy i Klasyczny Olsztyn | Kacper Dębek'],
  ['/polityka-prywatnosci/', /Polityka prywatności/],
] as const;

describe('discoverability', () => {
  for (const [path, title] of pages) {
    test(`${path} describes itself to browsers and link previews`, async ({
      e2e,
    }) => {
      await interpreter(commands, e2e)(
        ['i have already declined optional cookies'],
        ['im on the page', path],
        ['the page should be titled', title as string],
        ['the page should be in polish'],
        ['the canonical address should be', path],
        ['shared links should preview the page', path],
      );
    });
  }

  test('home page tells search engines about the business', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['i have already declined optional cookies'],
      ['im on the page', '/'],
      ['search engines should read the business details'],
    );
  });

  test('crawlers and security researchers find their files', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['the file should be served with', '/robots.txt', 'sitemap-index.xml'],
      ['the file should be served with', '/sitemap-index.xml', SITE],
      ['the file should be served with', '/llms.txt', 'Kacper Dębek'],
      ['the file should be served with', '/site.webmanifest', 'standalone'],
      [
        'the file should be served with',
        '/.well-known/security.txt',
        'Contact:',
      ],
    );
  });
});
