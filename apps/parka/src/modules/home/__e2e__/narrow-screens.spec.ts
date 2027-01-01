import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { APP_ROUTER } from '@/shared/router/routes';
import type { E2eId } from '@/__e2e__/selectors';

const WIDTHS = [320, 479, 480];
const ACTIONS = [
  'public-nav:sign-in',
  'public-nav:sign-up',
  'home:primary',
] as const satisfies readonly E2eId[];

const commands = {
  'i open the home page': async ({ page }: Ctx, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(APP_ROUTER.home());
  },
  'the page fits the screen': async (
    { page, getByE2e }: Ctx,
    width: number,
  ) => {
    for (const id of ACTIONS) {
      const box = (await getByE2e(id).boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  },
} satisfies CommandRegistry<Ctx>;

for (const width of WIDTHS) {
  test(`home and public navigation fit ${width} px`, async ({ e2e }) => {
    const run = interpreter(commands, e2e);
    await run(['i open the home page', width]);
    await expect(e2e.getByE2e('public-nav:sign-up')).toBeVisible();
    await run(['the page fits the screen', width]);
  });
}
