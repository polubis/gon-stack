import { render, screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { FabLayer } from '@/shared/navigation/overlay-nav/presentation/fab-rail';
import { Main } from '../presentation/main';

/** Opens the screen with the clock fixed to 2026-10-20 (month view unless the URL says otherwise). */
export const renderKnowledge = (search = '') => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 20, 13, 40));
  window.history.replaceState(null, '', `/app/knowledge/${search}`);
  return render(
    <>
      <Main />
      <FabLayer />
    </>,
  );
};

type User = ReturnType<typeof userEvent.setup>;

/** Opens a structure list ("Kategorie", "Katalogi", "Tagi") through the add menu, like a user does. */
export const openList = async (user: User, title: string) => {
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  await user.click(await screen.findByRole('menuitem', { name: title }));
  return within(await screen.findByRole('dialog', { name: title }));
};
