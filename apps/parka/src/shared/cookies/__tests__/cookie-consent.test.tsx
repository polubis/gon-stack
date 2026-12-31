import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { CookieConsent } from '../presentation/cookie-consent';

const renderConsent = () =>
  render(<CookieConsent privacyPolicyUrl="/privacy" />);

const banner = () =>
  screen.queryByRole('region', { name: 'Używamy plików cookie' });
const preferences = () =>
  screen.queryByRole('dialog', { name: 'Ustawienia plików cookie' });
const reopen = () =>
  screen.queryByRole('button', { name: 'Ustawienia cookie' });
const toggle = (name: string) => screen.getByRole('switch', { name });

describe('cookie consent', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('asks for consent on the first visit', async () => {
    renderConsent();

    expect(
      await screen.findByRole('region', { name: 'Używamy plików cookie' }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: /politykę prywatności/i }),
    ).toHaveAttribute('href', '/privacy');
    expect(reopen()).not.toBeInTheDocument();
  });

  it('accepts all and offers the settings button instead of the banner', async () => {
    const user = userEvent.setup();
    renderConsent();

    await user.click(
      await screen.findByRole('button', { name: 'Akceptuj wszystkie' }),
    );

    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Zapisano wybór');
    expect(reopen()).toBeVisible();
  });

  it('does not ask again after a reload once the choice is made', async () => {
    const user = userEvent.setup();
    const first = renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Odrzuć opcjonalne' }),
    );
    first.unmount();

    renderConsent();

    await waitFor(() => expect(reopen()).toBeVisible());
    expect(banner()).not.toBeInTheDocument();
  });

  it('hides the banner without saving a choice when dismissed', async () => {
    const user = userEvent.setup();
    const first = renderConsent();

    await user.click(
      await screen.findByRole('button', {
        name: 'Zamknij informację o plikach cookie',
      }),
    );

    expect(banner()).not.toBeInTheDocument();
    first.unmount();
    renderConsent();
    expect(
      await screen.findByRole('region', { name: 'Używamy plików cookie' }),
    ).toBeVisible();
  });

  it('keeps optional categories off in the preferences by default', async () => {
    const user = userEvent.setup();
    renderConsent();

    await user.click(
      await screen.findByRole('button', { name: 'Zarządzaj zgodami' }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Ustawienia plików cookie' }),
    ).toBeVisible();
    expect(screen.getByText('Zawsze aktywne')).toBeVisible();
    for (const name of ['Analityczne', 'Personalizacja', 'Marketingowe']) {
      expect(toggle(name)).toHaveAttribute('aria-checked', 'false');
    }
  });

  it('saves only the categories the user switched on', async () => {
    const user = userEvent.setup();
    const first = renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Zarządzaj zgodami' }),
    );

    await user.click(toggle('Analityczne'));
    expect(toggle('Analityczne')).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: 'Zapisz wybór' }));

    await waitFor(() => expect(preferences()).not.toBeInTheDocument());
    first.unmount();
    renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Ustawienia cookie' }),
    );
    expect(toggle('Analityczne')).toHaveAttribute('aria-checked', 'true');
    expect(toggle('Marketingowe')).toHaveAttribute('aria-checked', 'false');
  });

  it('turns every optional category off when rejected from preferences', async () => {
    const user = userEvent.setup();
    const first = renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Akceptuj wszystkie' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Ustawienia cookie' }),
    );
    expect(toggle('Marketingowe')).toHaveAttribute('aria-checked', 'true');

    await user.click(screen.getByRole('button', { name: 'Odrzuć opcjonalne' }));

    await waitFor(() => expect(preferences()).not.toBeInTheDocument());
    first.unmount();
    renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Ustawienia cookie' }),
    );
    expect(toggle('Marketingowe')).toHaveAttribute('aria-checked', 'false');
  });

  it('drops unsaved toggles when the preferences are closed', async () => {
    const user = userEvent.setup();
    renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Zarządzaj zgodami' }),
    );
    await user.click(toggle('Marketingowe'));

    await user.click(
      screen.getByRole('button', { name: 'Zamknij ustawienia plików cookie' }),
    );
    await waitFor(() => expect(preferences()).not.toBeInTheDocument());
    await user.click(
      await screen.findByRole('button', { name: 'Zarządzaj zgodami' }),
    );

    expect(toggle('Marketingowe')).toHaveAttribute('aria-checked', 'false');
  });

  it('dismisses the saved message on demand', async () => {
    const user = userEvent.setup();
    renderConsent();
    await user.click(
      await screen.findByRole('button', { name: 'Akceptuj wszystkie' }),
    );

    await user.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('starts from a fresh consent when stored data has another version', async () => {
    window.localStorage.setItem(
      'parka:cookie-consent',
      JSON.stringify({ version: 999, preferences: {}, updatedAt: '' }),
    );

    renderConsent();

    expect(
      await screen.findByRole('region', { name: 'Używamy plików cookie' }),
    ).toBeVisible();
  });

  it('restores the preferences dialog from the URL', async () => {
    window.history.replaceState(null, '', '/?modal=cookies');

    renderConsent();

    expect(
      await screen.findByRole('dialog', { name: 'Ustawienia plików cookie' }),
    ).toBeVisible();
  });
});
