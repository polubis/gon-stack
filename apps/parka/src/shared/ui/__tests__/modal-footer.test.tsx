import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MODAL_PADDING, ModalFooter } from '../modal-footer';

describe('ModalFooter', () => {
  it('shows its actions to the user', () => {
    render(
      <ModalFooter>
        <button type="button">Zapisz</button>
      </ModalFooter>,
    );

    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeVisible();
  });

  it('keeps the layout the caller asks for', () => {
    render(
      <ModalFooter className="flex justify-end" data-testid="footer">
        <button type="button">Gotowe</button>
      </ModalFooter>,
    );

    expect(screen.getByTestId('footer')).toHaveClass('flex', 'justify-end');
  });

  it('keeps side space equal to the vertical space also next to a scrollbar', () => {
    render(
      <ModalFooter data-testid="footer">
        <button type="button">Gotowe</button>
      </ModalFooter>,
    );

    // Side padding and bleed both subtract the scrollbar gutter (`modal-*` utilities).
    expect(MODAL_PADDING).toContain('modal-px-5');
    expect(screen.getByTestId('footer')).toHaveClass(
      'modal-px-5',
      'modal-bleed-5',
    );
  });
});
