import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auth, AuthUser } from '../domain/models';

const state = vi.hoisted(() => ({ auth: { status: 'checking' } as Auth }));

vi.mock('../presentation/context', () => ({
  useAuthContext: () => state.auth,
}));

const { withAuth } = await import('../presentation/with-auth');
const { ProtectedScreen } = await import('../presentation/protected-screen');

const Page = () => <h1>Panel</h1>;
const Guarded = withAuth(Page, {
  fallback: <ProtectedScreen />,
  minCheckMs: 300,
});

const SIGNED_IN: Auth = {
  status: 'authenticated',
  user: {
    id: 'u-1',
    email: 'ada@example.com',
    displayName: 'Ada',
    avatarUrl: null,
  } as AuthUser,
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('guarded screen', () => {
  it('announces the login check while the server is asked', () => {
    state.auth = { status: 'checking' };
    render(<Guarded />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Sprawdzanie logowania',
    );
    expect(screen.queryByRole('heading', { name: 'Panel' })).toBeNull();
  });

  it('keeps the checking screen for the minimum time even when signed in', () => {
    state.auth = SIGNED_IN;
    render(<Guarded />);

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Panel' })).toBeNull();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the sign-in invitation to a signed-out visitor', () => {
    state.auth = { status: 'unauthenticated' };
    render(<Guarded />);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(
      screen.getByRole('heading', { name: 'Ta strona jest chroniona' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Przejdź do logowania' }),
    ).toHaveAttribute('href', expect.stringContaining('sign-in'));
    expect(screen.queryByRole('heading', { name: 'Panel' })).toBeNull();
  });
});
