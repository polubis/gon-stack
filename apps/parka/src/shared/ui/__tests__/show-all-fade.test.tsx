import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FoldedList } from '../show-all-fade';

const box = () => screen.getByText('Wiersz').closest('div')!.parentElement!;

describe('folded list in a card', () => {
  it('rounds the fade corners of a bleeding list so it stays inside the card', () => {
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

    expect(box().className).toContain('rounded-b-[calc(var(--radius-3xl)');
    expect(
      screen.getByRole('button', { name: 'Pokaż wszystkie' }),
    ).toBeVisible();
  });

  it('keeps square corners when the list stays inside the card padding', () => {
    render(
      <FoldedList overflowing onShowAll={() => {}} data-e2e="ui:fold-toggle">
        <p>Wiersz</p>
      </FoldedList>,
    );

    expect(screen.getByText('Wiersz').parentElement!.className).not.toContain(
      'rounded-b',
    );
  });
});
