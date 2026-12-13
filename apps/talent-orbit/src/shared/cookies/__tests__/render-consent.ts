import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

export const STORAGE_KEY = 'talent-orbit:cookie-consent';

export const banner = () =>
  screen.queryByRole('region', { name: 'We use cookies' });

export const preferencesDialog = () =>
  screen.queryByRole('dialog', { name: 'Cookie preferences' });

export const button = (name: string) => screen.getByRole('button', { name });

export const optionalSwitch = (
  name: 'Analytics' | 'Personalization' | 'Marketing',
) => screen.getByRole('switch', { name });

/** Reopens the settings and lists the categories the visitor left switched on. */
export const savedChoice = async (user: UserEvent) => {
  await user.click(button('Cookie settings'));

  return screen
    .queryAllByRole('switch', { checked: true })
    .map((item) => item.getAttribute('aria-label'));
};
