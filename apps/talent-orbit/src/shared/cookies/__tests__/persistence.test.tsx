import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CookieConsent } from '@/shared/cookies';
import { banner, button, optionalSwitch, STORAGE_KEY } from './render-consent';

const visit = () => {
  render(<CookieConsent privacyPolicyUrl="/privacy-policy/" />);

  return userEvent.setup();
};

const storeConsent = (version: number) =>
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version,
      preferences: {
        essential: true,
        analytics: true,
        personalization: false,
        marketing: false,
      },
      updatedAt: '2026-01-01T00:00:00.000Z',
    }),
  );

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('returning visitor', () => {
  it('is not asked again and can change the saved choice', async () => {
    storeConsent(1);
    const user = visit();
    expect(banner()).not.toBeInTheDocument();

    await user.click(button('Cookie settings'));

    expect(optionalSwitch('Analytics')).toBeChecked();
    expect(optionalSwitch('Marketing')).not.toBeChecked();
  });

  it('keeps the settings button after closing preferences', async () => {
    storeConsent(1);
    const user = visit();
    await user.click(button('Cookie settings'));

    await user.keyboard('{Escape}');

    expect(banner()).not.toBeInTheDocument();
    expect(button('Cookie settings')).toBeInTheDocument();
  });

  it.each([
    { name: 'an outdated version', store: () => storeConsent(0) },
    {
      name: 'an unreadable record',
      store: () => window.localStorage.setItem(STORAGE_KEY, '{oops'),
    },
  ])('is asked again after $name', ({ store }) => {
    store();

    visit();

    expect(banner()).toBeInTheDocument();
  });

  it('can still close the notice when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const user = visit();

    await user.click(button('Accept all'));

    expect(banner()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Preferences saved');
  });
});

describe('saved confirmation', () => {
  it('disappears on its own after five seconds', () => {
    vi.useFakeTimers();
    visit();
    fireEvent.click(button('Accept all'));

    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('can be dismissed at once', async () => {
    const user = visit();
    await user.click(button('Accept all'));

    await user.click(button('Dismiss'));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
