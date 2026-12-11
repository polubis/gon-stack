import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { FoldedBox } from '../folded-box';

afterEach(() => window.history.replaceState(null, '', '/'));

const Rows = () => (
  <ul>
    {['Raz', 'Dwa', 'Trzy'].map((name) => (
      <li key={name}>{name}</li>
    ))}
  </ul>
);

describe('folded box', () => {
  it('shows the list without a button while nothing overflows', () => {
    render(
      <FoldedBox modal="rows" title="Wiersze">
        <Rows />
      </FoldedBox>,
    );

    expect(screen.getByText('Dwa')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Pokaż wszystkie' }),
    ).not.toBeInTheDocument();
  });

  it('opens the whole list in a popup and closes it', async () => {
    const user = userEvent.setup();
    render(
      <FoldedBox modal="rows" title="Wiersze" overflowing>
        <Rows />
      </FoldedBox>,
    );

    await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }));

    const popup = within(
      await screen.findByRole('dialog', { name: 'Wiersze' }),
    );
    expect(popup.getAllByRole('listitem')).toHaveLength(3);
    expect(new URLSearchParams(window.location.search).getAll('modal')).toEqual(
      ['rows'],
    );

    await user.click(popup.getByRole('button', { name: 'Zamknij' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
