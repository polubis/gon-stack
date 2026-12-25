import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { registerNavigator } from '@/shared/router/navigation';
import { AccountDrawer } from '../presentation/account-drawer';
import { AccountMenu } from '../presentation/account-menu';
import { AuthProvider } from '../presentation/context';
import { setProfileSummary } from '../presentation/profile-summary';
import { setUnreadSummary } from '../presentation/unread-summary';

/** Nav button and drawer, as every app shell mounts them. */
export const renderAccountArea = (placement: 'side' | 'bottom' = 'side') =>
  render(
    <AuthProvider>
      <AccountMenu placement={placement} />
      <AccountDrawer />
    </AuthProvider>,
  );

export const openPanel = async () => {
  const user = userEvent.setup();
  renderAccountArea();
  await user.click(await screen.findByRole('button', { name: /^Konto: / }));
  await screen.findByRole('radiogroup', { name: 'Zalogowane konta' });
  return user;
};

/** Clears what outlives one test: module stores, URL and the navigator. */
export const resetAccountArea = () => {
  window.history.replaceState(null, '', '/app/');
  setProfileSummary({ name: null, avatarUrl: null });
  setUnreadSummary(0);
  registerNavigator(null);
};
