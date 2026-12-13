import { expect } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { expectNoWcagViolations } from '@/__e2e__/axe';
import { test, type Ctx } from '@/__e2e__/test';

const { describe } = test;

const commands = {
  'im on the home page': ({ page }) => page.goto('/'),
  'the home root should be visible': ({ getByE2e }) =>
    expect(getByE2e('home:main')).toBeVisible(),
  'it should have no wcag violations': expectNoWcagViolations,
} satisfies CommandRegistry<Ctx>;

describe('home page accessibility', () => {
  test('has no automatic wcag violations', async ({ page, getByE2e }) => {
    await interpreter(commands, { page, getByE2e })(
      ['im on the home page'],
      ['the home root should be visible'],
      ['it should have no wcag violations'],
    );
  });
});
