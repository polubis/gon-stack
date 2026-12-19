import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from './test';

const WIDTHS = [320, 480, 640, 768, 1024, 1280, 1440, 1920];

type Motion = 'no-preference' | 'reduce';

const commands = {
  'i open the app on a screen': async (
    { page }: Ctx,
    width: number,
    motion: Motion,
  ) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
  },
  'the cookie notice enters with a fade and slide': async ({
    getByE2e,
  }: Ctx) => {
    const banner = getByE2e('cookies:banner');
    await banner.waitFor();
    await expect
      .poll(() => banner.evaluate((el) => getComputedStyle(el).animationName))
      .not.toBe('none');
  },
  'the cookie notice appears without motion': async ({ getByE2e }: Ctx) => {
    const banner = getByE2e('cookies:banner');
    await banner.waitFor();
    expect(
      await banner.evaluate((el) => getComputedStyle(el).animationName),
    ).toBe('none');
  },
  'the cookie notice is centered once settled': async ({
    getByE2e,
    page,
  }: Ctx) => {
    const banner = getByE2e('cookies:banner');
    await expect
      .poll(async () => {
        const box = (await banner.boundingBox())!;
        const viewport = page.viewportSize()!.width;
        return Math.abs(box.x - (viewport - box.x - box.width));
      })
      .toBeLessThanOrEqual(1);
  },
} satisfies CommandRegistry<Ctx>;

for (const width of WIDTHS) {
  test(`cookie notice enters smoothly and stays centered at ${width} px`, async ({
    e2e,
  }) => {
    const run = interpreter(commands, e2e);
    await run(['i open the app on a screen', width, 'no-preference']);
    await run(['the cookie notice enters with a fade and slide']);
    await run(['the cookie notice is centered once settled']);
  });
}

test('cookie notice skips the entry motion for reduced motion', async ({
  e2e,
}) => {
  const run = interpreter(commands, e2e);
  await run(['i open the app on a screen', 390, 'reduce']);
  await run(['the cookie notice appears without motion']);
});
