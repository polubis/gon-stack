import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'im on the home page': ({ page }) => page.goto('/'),
  'i continue': ({ getByE2e }) => getByE2e('home:continue').click(),
  'i choose to create an account': ({ getByE2e }) =>
    getByE2e('sign-in:create-account').click(),
  'i go back to sign in': ({ getByE2e }) => getByE2e('sign-up:sign-in').click(),
  'i should be on': ({ page }, path: '/sign-in/' | '/sign-up/') =>
    expect(page).toHaveURL(path),
} satisfies CommandRegistry<Ctx>;

describe('getting into the app', () => {
  test('leads from home to sign in, sign up and back', async ({
    page,
    getByE2e,
  }) => {
    await interpreter(commands, { page, getByE2e })(
      ['im on the home page'],
      ['i continue'],
      ['i should be on', '/sign-in/'],
      ['i choose to create an account'],
      ['i should be on', '/sign-up/'],
      ['i go back to sign in'],
      ['i should be on', '/sign-in/'],
    );
  });
});
