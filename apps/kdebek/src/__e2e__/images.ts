import type { Page } from '@playwright/test';

// decode() (unlike the load event) guarantees the browser has actually
// rasterized the image. It never settles for a lazy image which was not asked
// for yet (far below the fold), so every one is made eager first: otherwise the
// full page screenshot is what starts the download and races it. No time cap:
// an image which never arrives has to fail the test. aria-hidden filters out
// the about-gallery's inactive carousel slides, which stay unfetched once time
// is frozen.
export const imagesDecoded = (page: Page) =>
  page.evaluate(() =>
    Promise.all(
      Array.from(document.images)
        .filter((img) => img.getAttribute('aria-hidden') !== 'true')
        .map((img) => {
          img.loading = 'eager';
          return img.decode().catch(() => undefined);
        }),
    ),
  );
