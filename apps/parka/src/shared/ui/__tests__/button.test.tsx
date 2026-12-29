import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../controls';

describe('button', () => {
  it('ignores clicks while disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button type="submit" disabled onClick={onClick}>
        Zapisz
      </Button>,
    );

    const save = screen.getByRole('button', { name: 'Zapisz' });
    await user.click(save);

    expect(save).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
