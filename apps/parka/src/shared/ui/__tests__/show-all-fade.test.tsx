import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FoldedList } from '../show-all-fade';

const showAll = () => screen.queryByRole('button', { name: 'Pokaż wszystkie' });

describe('folded list in a card', () => {
  it('offers to show all rows when the list overflows', () => {
    render(
      <FoldedList overflowing onShowAll={() => {}} data-e2e="ui:fold-toggle">
        <p>Wiersz</p>
      </FoldedList>,
    );

    expect(screen.getByText('Wiersz')).toBeVisible();
    expect(showAll()).toBeVisible();
  });

  it('keeps the rows of a bleeding list next to the toggle', () => {
    render(
      <FoldedList
        bleed
        overflowing
        onShowAll={() => {}}
        data-e2e="ui:fold-toggle"
      >
        <p>Wiersz</p>
      </FoldedList>,
    );

    expect(screen.getByText('Wiersz')).toBeVisible();
    expect(showAll()).toBeVisible();
  });

  it('offers nothing when the list fits in the box', () => {
    render(
      <FoldedList onShowAll={() => {}} data-e2e="ui:fold-toggle">
        <p>Wiersz</p>
      </FoldedList>,
    );

    expect(screen.getByText('Wiersz')).toBeVisible();
    expect(showAll()).toBeNull();
  });

  it('opens the full list on click', async () => {
    const onShowAll = vi.fn();
    render(
      <FoldedList overflowing onShowAll={onShowAll} data-e2e="ui:fold-toggle">
        <p>Wiersz</p>
      </FoldedList>,
    );

    await userEvent.click(showAll()!);

    expect(onShowAll).toHaveBeenCalledTimes(1);
  });

  it('opens the full list from the keyboard', async () => {
    const onShowAll = vi.fn();
    render(
      <FoldedList overflowing onShowAll={onShowAll} data-e2e="ui:fold-toggle">
        <p>Wiersz</p>
      </FoldedList>,
    );

    await userEvent.tab();
    expect(showAll()).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    expect(onShowAll).toHaveBeenCalledTimes(1);
  });
});
