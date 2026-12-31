import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoA11yViolations } from '@/__e2e__/axe';
import { seedAcceptedConsent } from '@/__e2e__/cookie-consent';
import { stubYoutube } from '@/__e2e__/network';
import { test, type Ctx } from '@/__e2e__/test';

const viewports = [320, 480, 640, 768, 1024, 1280, 1440, 1920];

const createCommands = () => {
  const youtubeRequests: string[] = [];

  return {
    'i have already accepted cookies': ({ page }) => seedAcceptedConsent(page),
    'i track requests to youtube': ({ page }) =>
      stubYoutube(page, () => youtubeRequests.push(page.url())),
    'i prefer the dark color scheme': ({ page }) =>
      page.emulateMedia({ colorScheme: 'dark' }),
    'im on the home page': ({ page }) => page.goto('/'),
    'i open the company offer': async ({ page, getByE2e }) => {
      await getByE2e('home:offer-tab:company').click();
      await expect(
        page.getByRole('button', { name: /^Masaż biurowy/, expanded: true }),
      ).toBeVisible();
    },
    'i see the video placeholder': ({ getByE2e }) =>
      expect(getByE2e('home:offer-video-placeholder')).toBeVisible(),
    'the placeholder should be fully visible': async ({ getByE2e }) => {
      const placeholder = getByE2e('home:offer-video-placeholder');
      const container = placeholder.locator('..');
      await placeholder.scrollIntoViewIfNeeded();
      const [p, c] = await Promise.all([
        placeholder.boundingBox(),
        container.boundingBox(),
      ]);
      expect(p).not.toBeNull();
      expect(c).not.toBeNull();
      // Content must sit inside the box, never clipped by it
      expect(p!.height).toBeGreaterThanOrEqual(c!.height - 1);
      const overflow = await placeholder.evaluate(
        (el) =>
          el.scrollHeight > el.clientHeight + 1 ||
          el.scrollWidth > el.clientWidth + 1,
      );
      expect(overflow).toBe(false);
      await expect(getByE2e('home:offer-video-load')).toBeInViewport();
    },
    'no iframe should exist': ({ page }) =>
      expect(page.locator('iframe')).toHaveCount(0),
    'no request should go to youtube': async ({ page }) => {
      await page.waitForTimeout(500);
      expect(youtubeRequests).toEqual([]);
    },
    'i load the video': ({ getByE2e }) =>
      getByE2e('home:offer-video-load').click(),
    'the video iframe should appear': ({ getByE2e }) =>
      expect(getByE2e('home:offer-video-frame')).toHaveAttribute(
        'src',
        /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
      ),
    'the placeholder should be gone': ({ getByE2e }) =>
      expect(getByE2e('home:offer-video-placeholder')).toHaveCount(0),
    'the video should be focused and titled': async ({ getByE2e }) => {
      const frame = getByE2e('home:offer-video-frame');
      await expect(frame).toBeFocused();
      await expect(frame).toHaveAttribute(
        'title',
        'Masaż biurowy dla firm — Kacper Dębek',
      );
    },
    'it should have no wcag violations': ({ page }) =>
      expectNoA11yViolations(page),
  } satisfies CommandRegistry<Ctx>;
};

test.describe('home offer video consent', () => {
  test('loads nothing from youtube until the visitor clicks', async ({
    e2e,
  }) => {
    await interpreter(createCommands(), e2e)(
      ['i have already accepted cookies'],
      ['i track requests to youtube'],
      ['im on the home page'],
      ['i open the company offer'],
      ['i see the video placeholder'],
      ['no iframe should exist'],
      ['no request should go to youtube'],
      ['i load the video'],
      ['the video iframe should appear'],
      ['the placeholder should be gone'],
    );
  });

  test('hands focus to the loaded video', async ({ e2e }) => {
    await interpreter(createCommands(), e2e)(
      ['i have already accepted cookies'],
      ['i track requests to youtube'],
      ['im on the home page'],
      ['i open the company offer'],
      ['i load the video'],
      ['the video should be focused and titled'],
    );
  });

  test('placeholder has no wcag violations', async ({ e2e }) => {
    await interpreter(createCommands(), e2e)(
      ['i have already accepted cookies'],
      ['im on the home page'],
      ['i open the company offer'],
      ['i see the video placeholder'],
      ['it should have no wcag violations'],
    );
  });

  test('placeholder has no wcag violations in dark mode', async ({ e2e }) => {
    await interpreter(createCommands(), e2e)(
      ['i prefer the dark color scheme'],
      ['i have already accepted cookies'],
      ['im on the home page'],
      ['i open the company offer'],
      ['i see the video placeholder'],
      ['it should have no wcag violations'],
    );
  });

  for (const width of viewports) {
    test.describe(`at ${width}px`, () => {
      test.use({ viewport: { width, height: 900 } });

      test('placeholder is fully visible', async ({ e2e }) => {
        await interpreter(createCommands(), e2e)(
          ['i have already accepted cookies'],
          ['im on the home page'],
          ['i open the company offer'],
          ['the placeholder should be fully visible'],
        );
      });
    });
  }
});
