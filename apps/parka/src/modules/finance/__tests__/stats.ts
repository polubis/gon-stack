import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/** Waits for the loaded view, then opens the statistics popup. */
export const openStats = async () => {
  await screen.findByRole('heading', { name: 'Wydatki' });
  await userEvent.click(screen.getByRole('button', { name: 'Statystyki' }));
  return screen.findByRole('dialog', { name: 'Statystyki' });
};
