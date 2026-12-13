import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CookieConsent } from '@/shared/cookies';
import {
  banner,
  button,
  preferencesDialog,
  savedChoice,
} from './render-consent';

const visit = () => {
  render(<CookieConsent privacyPolicyUrl="/privacy-policy/" />);

  return userEvent.setup();
};

beforeEach(() => window.localStorage.clear());

describe('cookie banner', () => {
  it('asks a first time visitor and links the privacy policy', () => {
    visit();

    expect(banner()).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Read our Privacy Policy' }),
    ).toHaveAttribute('href', '/privacy-policy/');
    expect(
      screen.queryByRole('button', { name: 'Cookie settings' }),
    ).not.toBeInTheDocument();
  });

  it('accepts every category', async () => {
    const user = visit();

    await user.click(button('Accept all'));

    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Preferences saved');
    expect(await savedChoice(user)).toEqual([
      'Analytics',
      'Personalization',
      'Marketing',
    ]);
  });

  it('keeps only essential cookies when optional are rejected', async () => {
    const user = visit();

    await user.click(button('Reject optional'));

    expect(banner()).not.toBeInTheDocument();
    expect(await savedChoice(user)).toEqual([]);
  });

  it('closes without recording a choice when dismissed', async () => {
    const user = visit();

    await user.click(button('Dismiss cookie notice'));

    expect(banner()).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cookie settings' }),
    ).not.toBeInTheDocument();
  });

  it('can be answered with the keyboard alone', async () => {
    const user = visit();

    await user.tab();
    expect(button('Dismiss cookie notice')).toHaveFocus();
    await user.tab();
    await user.tab();
    expect(button('Reject optional')).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(banner()).not.toBeInTheDocument();
    expect(await savedChoice(user)).toEqual([]);
  });

  it('opens preferences on request', async () => {
    const user = visit();

    await user.click(button('Manage preferences'));

    expect(preferencesDialog()).toBeInTheDocument();
  });
});
