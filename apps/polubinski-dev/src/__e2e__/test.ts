import { expect } from '@playwright/test';
import { createE2eTest, type E2eContext } from '@repo/vibe-test';
import type { E2eId } from './selectors';

// Any uncaught error in the page fails the test that opened it.
export const test = createE2eTest<E2eId>().extend<{ noPageErrors: void }>({
  noPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await use();

      expect(errors, 'uncaught errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export type Ctx = E2eContext<E2eId>;
