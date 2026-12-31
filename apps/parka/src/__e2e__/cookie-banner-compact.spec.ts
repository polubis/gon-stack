import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';
import { APP_ROUTER } from '@/shared/router/routes';

const WIDTHS = [320, 480];

const commands = {
  'i open the app on a small screen': async ({ page }: Ctx, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
  },
  'the cookie notice leaves most of the screen free': async ({
    getByE2e,
  }: Ctx) => {
    const banner = getByE2e('cookies:banner');
    await banner.waitFor();
    const box = (await banner.boundingBox())!;
    expect(box.height).toBeLessThanOrEqual(800 * 0.5);
  },
  'the reject and accept buttons share one row': async ({ getByE2e }: Ctx) => {
    const reject = (await getByE2e('cookies:reject-optional').boundingBox())!;
    const accept = (await getByE2e('cookies:accept-all').boundingBox())!;
    expect(Math.abs(reject.y - accept.y)).toBeLessThanOrEqual(1);
  },
  'i open sign-in on a small screen': async ({ page }: Ctx, width: number) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto(APP_ROUTER.signIn());
    // The island is ready once React owns the form.
    await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  },
  'i can use the whole form with the notice still shown': async ({
    getByE2e,
  }: Ctx) => {
    await expect(getByE2e('cookies:banner')).toBeVisible();
    // A trial click fails when another element would receive the pointer.
    await getByE2e('auth:email').click({ trial: true });
    await getByE2e('auth:password').click({ trial: true });
    await getByE2e('auth:submit').click({ trial: true });
  },
  'i can close the notice': async ({ getByE2e }: Ctx) => {
    await getByE2e('cookies:dismiss').click();
    await expect(getByE2e('cookies:banner')).toBeHidden();
  },
} satisfies CommandRegistry<Ctx>;

for (const width of WIDTHS) {
  test(`cookie notice stays compact at ${width} px`, async ({ e2e }) => {
    const run = interpreter(commands, e2e);
    await run(['i open the app on a small screen', width]);
    await run(['the cookie notice leaves most of the screen free']);
    await run(['the reject and accept buttons share one row']);
  });
}

for (const width of WIDTHS) {
  test(`cookie notice leaves the sign-in form usable at ${width} px`, async ({
    e2e,
  }) => {
    const run = interpreter(commands, e2e);
    await run(['i open sign-in on a small screen', width]);
    await run(['i can use the whole form with the notice still shown']);
    await run(['i can close the notice']);
  });
}
