import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DeleteDialog } from '../presentation/delete-dialog';

const setup = () => {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <DeleteDialog
      modal="delete"
      name="Food"
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  return { user, onConfirm, onClose };
};

describe('category delete confirmation', () => {
  it('asks about the category by name and warns about usage', () => {
    setup();

    expect(
      screen.getByRole('dialog', { name: 'Usunąć kategorię „Food”?' }),
    ).toHaveAccessibleDescription(
      /używanej przez wydatki lub limity nie da się usunąć/,
    );
  });

  it('deletes only after the confirm button', async () => {
    const { user, onConfirm, onClose } = setup();
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Usuń' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('can be confirmed with the keyboard', async () => {
    const { user, onConfirm } = setup();

    screen.getByRole('button', { name: 'Usuń' }).focus();
    await user.keyboard('{Enter}');

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('keeps the category when cancelled', async () => {
    const { user, onConfirm, onClose } = setup();

    await user.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('closes on Escape without deleting', async () => {
    const { user, onConfirm, onClose } = setup();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
