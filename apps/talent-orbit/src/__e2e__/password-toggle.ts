import { expect, type Locator } from '@playwright/test';

// client:load islands render before React attaches handlers — retry until click works.
export const waitForPasswordToggle = async ({
  toggle,
  password,
}: {
  toggle: Locator;
  password: Locator;
}) => {
  await expect(async () => {
    await toggle.click();
    await expect(password).toHaveAttribute('type', 'text');
  }).toPass();

  await toggle.click();
  await expect(password).toHaveAttribute('type', 'password');
};
