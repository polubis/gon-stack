import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { signInAsTestUser } from '@/__e2e__/session';
import { installBackend } from '@/modules/finance/__e2e__/fake-backend';
import { APP_ROUTER } from '@/shared/router/routes';

/** Silent MPEG-1 Layer III frames: a tiny but valid mp3 the browser decodes. */
const mp3 = (name: string, frames = 20) => ({
  name,
  mimeType: 'audio/mpeg',
  buffer: Buffer.concat(
    Array.from({ length: frames }, () =>
      Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(413)]),
    ),
  ),
});

const played = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as { played: number }).played);

const commands = {
  'the browser counts custom sound plays': async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { played: number };
      w.played = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        w.played += 1;
        return start.apply(this, args);
      };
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
  'i upload an mp3 for the create sound': async ({ getByE2e }) => {
    await getByE2e('settings:sound-file:create').setInputFiles(mp3('ding.mp3'));
    await expect(getByE2e('settings:sound-name:create')).toContainText(
      'ding.mp3',
    );
  },
  'it plays at once': async ({ page }) => {
    await expect.poll(() => played(page)).toBe(1);
  },
  'it is still applied after a reload': async ({ page, getByE2e }) => {
    await page.reload();
    await expect(getByE2e('settings:sound-name:create')).toContainText(
      'ding.mp3',
    );
  },
  'a wrong file is refused with a message': async ({ getByE2e }) => {
    await getByE2e('settings:sound-file:edit').setInputFiles({
      name: 'voice.wav',
      mimeType: 'audio/wav',
      buffer: Buffer.alloc(100),
    });
    await expect(getByE2e('settings:sound-toast')).toContainText(
      'Nieobsługiwany plik',
    );
    await expect(getByE2e('settings:sound-name:edit')).toHaveCount(0);
  },
  'an oversized file is refused with a message': async ({ getByE2e }) => {
    await getByE2e('settings:sound-file:external').setInputFiles(
      mp3('huge.mp3', 700),
    );
    await expect(getByE2e('settings:sound-toast').last()).toContainText(
      'Plik jest za duży',
    );
  },
  'i remove it and the alert warns about the default sound': async ({
    page,
    getByE2e,
  }) => {
    await getByE2e('settings:sound-remove:create').click();
    await expect(getByE2e('settings:sound-confirm-dialog')).toContainText(
      'domyślny dźwięk',
    );
    await getByE2e('settings:sound-confirm').click();
    await expect(getByE2e('settings:sound-name:create')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  },
  'the default sound plays again': async ({ page, getByE2e }) => {
    const before = await played(page);
    await getByE2e('settings:sound-play:create').click();
    await page.waitForTimeout(300);
    expect(await played(page)).toBe(before);
  },
} satisfies CommandRegistry<Ctx>;

test.use({ viewport: { width: 1440, height: 900 }, video: 'on' });

test.describe('custom sounds', () => {
  test('a user uploads, applies and removes a custom sound', async ({
    e2e,
  }) => {
    await interpreter(commands, e2e)(
      ['the browser counts custom sound plays'],
      ['i open the settings'],
      ['i upload an mp3 for the create sound'],
      ['it plays at once'],
      ['it is still applied after a reload'],
      ['a wrong file is refused with a message'],
      ['an oversized file is refused with a message'],
      ['i remove it and the alert warns about the default sound'],
      ['the default sound plays again'],
    );
  });
});
