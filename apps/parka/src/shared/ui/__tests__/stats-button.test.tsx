import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { StatsButton } from '../stats-button';

afterEach(() => window.history.replaceState(null, '', '/'));

describe('stats button', () => {
  it('opens a work in progress modal and closes it', async () => {
    const user = userEvent.setup();
    render(<StatsButton />);

    await user.click(screen.getByRole('button', { name: 'Statystyki' }));

    const dialog = await screen.findByRole('dialog', { name: 'Statystyki' });
    expect(dialog).toHaveTextContent('Work in progress');

    await user.click(screen.getByRole('button', { name: 'Zamknij' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
