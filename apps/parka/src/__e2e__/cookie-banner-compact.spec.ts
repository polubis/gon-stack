import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';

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
} satisfies CommandRegistry<Ctx>;

for (const width of WIDTHS) {
  test(`cookie notice stays compact at ${width} px`, async ({ e2e }) => {
    const run = interpreter(commands, e2e);
    await run(['i open the app on a small screen', width]);
    await run(['the cookie notice leaves most of the screen free']);
    await run(['the reject and accept buttons share one row']);
  });
}
