import type { Page } from '@playwright/test';

export const BEACON_URL = 'https://static.cloudflareinsights.com/beacon.min.js';

export const ANALYTICS_SCRIPT = 'script#cloudflare-web-analytics';

const isYoutube = (url: URL) => /youtube|google|ytimg|ggpht/.test(url.href);

// Stubbed so no suite depends on the network; `onRequest` records attempts.
export const stubBeacon = (page: Page, onRequest?: () => void) =>
  page.route(BEACON_URL, (route) => {
    onRequest?.();

    return route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'export default {};',
    });
  });

export const stubYoutube = (page: Page, onRequest?: () => void) =>
  page.route(isYoutube, (route) => {
    onRequest?.();

    return route.fulfill({ status: 200, body: '<html></html>' });
  });
