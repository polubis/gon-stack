import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

const KINDS = ['create', 'edit', 'delete', 'external', 'dictation'] as const;

const commands = {
  'the browser counts played sounds': async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { played: number };
      w.played = 0;
      class Audio {
        state = 'running';
        currentTime = 0;
        destination = {};
        resume = () => Promise.resolve();
        createBiquadFilter = () => ({
          frequency: {},
          connect: (n: unknown) => n,
        });
        createDynamicsCompressor = () => ({ connect: (n: unknown) => n });
        createGain = () => ({
          gain: {
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
          },
          connect: (n: unknown) => n,
        });
        createOscillator = () => ({
          frequency: {},
          connect: (n: unknown) => n,
          start: () => (w.played += 1),
          stop: () => {},
        });
      }
      (window as unknown as { AudioContext: unknown }).AudioContext = Audio;
    });
  },
  'i open the settings': async ({ page }) => {
    await signInAsTestUser(page);
    await installBackend(page, {
      categories: [],
      expenses: [],
      limits: [],
      recurring: [],
    });
    await page.goto(APP_ROUTER.settings());
  },
  'each effect has a play button that makes a sound': async ({
    page,
    getByE2e,
  }) => {
    for (const kind of KINDS) {
      const before = await page.evaluate(
        () => (window as unknown as { played: number }).played,
      );
      await getByE2e(`settings:sound-play:${kind}`).click();
      await expect
        .poll(() =>
          page.evaluate(() => (window as unknown as { played: number }).played),
        )
        .toBeGreaterThan(before);
    }
  },
} satisfies CommandRegistry<Ctx>;

test.use({ viewport: { width: 1440, height: 900 }, video: 'on' });

test.describe('sound preview', () => {
  test('every sound effect can be played from settings', async ({ e2e }) => {
    await interpreter(commands, e2e)(
      ['the browser counts played sounds'],
      ['i open the settings'],
      ['each effect has a play button that makes a sound'],
    );
  });
});
