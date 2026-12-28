import { act, screen, within } from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { setProfileSummary } from '../presentation/profile-summary';
import { setUnreadSummary } from '../presentation/unread-summary';
import { renderAccountArea, resetAccountArea } from './account-app';
import { ADA, serveAccounts, server } from './account-server';

const button = () => screen.findByRole('button', { name: /^Konto: / });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(resetAccountArea);
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('account button in the navigation', () => {
  it.each([
    ['side', 'Konto: Ada, ada@parka.test'],
    ['bottom', 'Konto: ada@parka.test'],
  ] as const)(
    'names the signed-in account on the %s nav',
    async (placement, name) => {
      serveAccounts();

      renderAccountArea(placement);

      expect(await button()).toHaveAccessibleName(name);
    },
  );

  it('says the email once when it is all the side nav shows', async () => {
    serveAccounts([{ ...ADA, displayName: null }]);

    renderAccountArea('side');

    expect(await button()).toHaveAccessibleName('Konto: ada@parka.test');
  });

  it('names the button after what the side nav shows', async () => {
    serveAccounts();
    renderAccountArea('side');
    const trigger = await button();

    act(() => setProfileSummary({ name: 'Ada Lovelace' }));
    act(() => setUnreadSummary(3));

    expect(within(trigger).getByText('Ada Lovelace')).toBeVisible();
    expect(trigger).toHaveAccessibleName(
      'Konto: Ada Lovelace, ada@parka.test, nieprzeczytane powiadomienia: 3',
    );
  });

  it('is absent for a signed-out visitor', async () => {
    serveAccounts([]);

    renderAccountArea();
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('follows the unread total as notifications change it', async () => {
    serveAccounts();
    renderAccountArea();
    const trigger = await button();

    act(() => setUnreadSummary(3));
    expect(trigger).toHaveAccessibleName(
      'Konto: Ada, ada@parka.test, nieprzeczytane powiadomienia: 3',
    );
    expect(trigger).toHaveTextContent('3');

    act(() => setUnreadSummary(27));
    expect(trigger).toHaveTextContent('9+');
    expect(trigger).toHaveAccessibleName(/powiadomienia: 27$/);

    act(() => setUnreadSummary(0));
    expect(trigger).toHaveAccessibleName('Konto: Ada, ada@parka.test');
    expect(trigger).not.toHaveTextContent('9+');
  });

  it('follows the chosen name and picture on the side nav', async () => {
    serveAccounts();
    renderAccountArea('side');
    const trigger = await button();
    expect(trigger).toHaveTextContent('Ada');

    act(() => setProfileSummary({ name: 'Ada Lovelace' }));
    act(() => setProfileSummary({ avatarUrl: 'http://cdn/me.webp' }));

    expect(trigger).toHaveTextContent('Ada Lovelace');
    expect(within(trigger).getByRole('presentation')).toHaveAttribute(
      'src',
      'http://cdn/me.webp',
    );
  });

  it('shows the login picture on the bottom nav', async () => {
    serveAccounts([{ ...ADA, avatarUrl: 'http://cdn/login.webp' }]);

    renderAccountArea('bottom');

    expect(within(await button()).getByRole('presentation')).toHaveAttribute(
      'src',
      'http://cdn/login.webp',
    );
  });

  it('shows a plain icon on the bottom nav without a picture', async () => {
    serveAccounts();

    renderAccountArea('bottom');

    const trigger = await button();
    expect(within(trigger).queryByRole('presentation')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('Konto');
  });
});
