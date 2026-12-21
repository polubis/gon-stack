import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { getAgreement } from '@repo/compliance/get-agreement';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cookiesStorage, startCookies } from '../consent';

let handle: ReturnType<typeof startCookies> | undefined;

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  document.body.innerHTML = '<main>App</main>';
});

afterEach(() => handle?.destroy());

const banner = () => screen.queryByRole('region', { name: 'We use cookies' });
const preferences = () =>
  screen.queryByRole('dialog', { name: 'Cookie preferences' });

describe('parka cookies', () => {
  it('asks for consent on the first visit without blocking the page', async () => {
    handle = startCookies();

    expect(
      await screen.findByRole('region', { name: 'We use cookies' }),
    ).toBeVisible();
    expect(screen.getByRole('main')).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Read our Privacy Policy' }),
    ).toHaveAttribute('href', expect.stringContaining('privacy-policy'));
  });

  it('accepts all agreements and confirms with a message', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Accept all' }),
    );

    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Preferences saved');
    for (const type of ['performance', 'functional', 'marketing'] as const)
      expect(getAgreement(type, cookiesStorage)).toBe(true);
  });

  it('saves only the agreements switched on', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Manage preferences' }),
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Analytics' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Save preferences' }),
    );

    expect(getAgreement('performance', cookiesStorage)).toBe(true);
    expect(getAgreement('marketing', cookiesStorage)).toBe(false);
  });

  it('hides the banner without saving a choice when dismissed', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Dismiss cookie notice' }),
    );

    expect(banner()).not.toBeInTheDocument();
    expect(window.localStorage.getItem(cookiesStorage.key)).toBeNull();
  });

  it('restores the preferences dialog from the URL', async () => {
    window.history.replaceState(null, '', '/?modal=cookies');
    handle = startCookies();

    expect(
      await screen.findByRole('dialog', { name: 'Cookie preferences' }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Close cookie preferences' }),
    );

    expect(preferences()).not.toBeInTheDocument();
  });

  it('opens preferences into the URL', async () => {
    handle = startCookies();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Manage preferences' }),
    );

    expect(window.location.search).toBe('?modal=cookies');
  });
});
