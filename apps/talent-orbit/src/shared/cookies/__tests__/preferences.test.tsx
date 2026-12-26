import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CookieConsent } from '@/shared/cookies';
import {
  banner,
  button,
  optionalSwitch,
  preferencesDialog,
  savedChoice,
} from './render-consent';

const openPreferences = async () => {
  // No timer between the actions: less waiting for a turn on a busy machine.
  const user = userEvent.setup({ delay: null });
  render(<CookieConsent privacyPolicyUrl="/privacy-policy/" />);
  await user.click(button('Manage preferences'));

  return user;
};

beforeEach(() => window.localStorage.clear());

describe('cookie preferences', () => {
  it('offers optional categories switched off and essential locked', async () => {
    await openPreferences();

    expect(screen.getAllByRole('switch')).toHaveLength(3);
    for (const name of ['Analytics', 'Personalization', 'Marketing'] as const) {
      expect(optionalSwitch(name)).not.toBeChecked();
    }
    expect(screen.getByText('Always active')).toBeInTheDocument();
    expect(
      screen.queryByRole('switch', { name: 'Essential' }),
    ).not.toBeInTheDocument();
  });

  it('saves exactly the chosen categories', async () => {
    const user = await openPreferences();

    await user.click(optionalSwitch('Analytics'));
    await user.click(optionalSwitch('Marketing'));
    await user.click(optionalSwitch('Marketing'));
    await user.click(button('Save preferences'));

    expect(preferencesDialog()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Preferences saved');
    expect(await savedChoice(user)).toEqual(['Analytics']);
  });

  it('toggles a category with the keyboard', async () => {
    const user = await openPreferences();

    optionalSwitch('Personalization').focus();
    await user.keyboard(' ');

    expect(optionalSwitch('Personalization')).toBeChecked();
  });

  it('accepts all from the dialog', async () => {
    const user = await openPreferences();

    await user.click(button('Accept all'));

    expect(await savedChoice(user)).toEqual([
      'Analytics',
      'Personalization',
      'Marketing',
    ]);
  });

  it('rejects optional from the dialog even after switching one on', async () => {
    const user = await openPreferences();

    await user.click(optionalSwitch('Analytics'));
    await user.click(button('Reject optional'));

    expect(await savedChoice(user)).toEqual([]);
  });

  it('returns to the banner when closed before any choice', async () => {
    const user = await openPreferences();

    await user.keyboard('{Escape}');

    expect(preferencesDialog()).not.toBeInTheDocument();
    expect(banner()).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('forgets unsaved changes when reopened', async () => {
    const user = await openPreferences();
    await user.click(optionalSwitch('Analytics'));
    await user.click(button('Close cookie preferences'));

    await user.click(button('Manage preferences'));

    expect(optionalSwitch('Analytics')).not.toBeChecked();
  });
});
