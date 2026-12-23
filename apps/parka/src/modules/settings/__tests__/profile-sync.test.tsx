import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import {
  setProfileSummary,
  useProfileSummary,
} from '@/shared/auth/presentation/profile-summary';
import {
  AccountProfileSync,
  ProfileEditModal,
} from '../presentation/profile-modal';
import { failure, settingsBackend, variants } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => setProfileSummary({ name: null, avatarUrl: null }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

/** What the navigation and the account drawer read. */
const Nav = () => {
  const { name, avatarUrl } = useProfileSummary();
  return (
    <nav>
      <p>{name ?? 'bez nazwy'}</p>
      {avatarUrl ? <img alt="avatar" src={avatarUrl} /> : null}
    </nav>
  );
};

const withPicture = () =>
  http.get('/api/avatar/', () =>
    HttpResponse.json({ code: 200, data: { variants: variants('u') } }),
  );

describe('profile in the navigation', () => {
  it('fills in the name and a sharp enough picture on app load', async () => {
    server.use(withPicture(), ...settingsBackend().handlers);

    render(
      <>
        <AccountProfileSync />
        <Nav />
      </>,
    );

    expect(await screen.findByText('Ada')).toBeVisible();
    expect(await screen.findByRole('img', { name: 'avatar' })).toHaveAttribute(
      'src',
      expect.stringContaining('/128.webp'),
    );
  });

  it('keeps the name when the picture cannot be loaded', async () => {
    server.use(
      http.get('/api/avatar/', () => failure('boom')),
      ...settingsBackend().handlers,
    );

    render(
      <>
        <AccountProfileSync />
        <Nav />
      </>,
    );

    expect(await screen.findByText('Ada')).toBeVisible();
    expect(screen.queryByRole('img', { name: 'avatar' })).toBeNull();
  });

  it('follows a name saved in the profile editor', async () => {
    server.use(...settingsBackend().handlers);
    window.history.replaceState(null, '', '/app/?modal=profile');
    render(
      <>
        <ProfileEditModal />
        <Nav />
      </>,
    );
    const field = await screen.findByRole('textbox', {
      name: 'Imię i nazwisko',
    });

    await userEvent.type(field, ' Lovelace{Enter}');

    expect(await screen.findByText('Ada Lovelace')).toBeVisible();
  });
});
