import { createE2eTest, type E2eContext } from '@repo/vibe-test';
import type { E2eId } from './selectors';

/** The project whose specs have no backend of their own. */
const FAKE_BACKEND_PROJECT = 'chromium';

export const test = createE2eTest<E2eId>().extend<{ offlineApi: void }>({
  // Calls a spec did not stub are answered here, like the server answers a
  // visitor without a session, so they never reach the preview server and fill its log.
  // Page routes run first: every stub of a spec still wins.
  offlineApi: [
    async ({ context }, use, testInfo) => {
      if (testInfo.project.name === FAKE_BACKEND_PROJECT)
        await context.route('**/api/**', (route) =>
          route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 401,
              type: 'unauthorized',
              message: 'Unauthorized',
            }),
          }),
        );
      await use();
    },
    { auto: true },
  ],
});

/** Context handed to every interpreter command in Parka's e2e specs. */
export type Ctx = E2eContext<E2eId>;
