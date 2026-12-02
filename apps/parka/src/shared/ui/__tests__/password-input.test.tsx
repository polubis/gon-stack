import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Field } from '../controls';
import { PasswordInput } from '../password-input';

const setup = () => {
  render(
    <Field label="Hasło">
      <PasswordInput value="secret1" onChange={() => {}} />
    </Field>,
  );
  return userEvent.setup();
};

describe('password input', () => {
  it('hides the password until user reveals it', async () => {
    const user = setup();

    expect(screen.getByLabelText('Hasło')).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Pokaż hasło' }));

    expect(screen.getByLabelText('Hasło')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ukryj hasło' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('never offers dictation, also while revealed', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Pokaż hasło' }));

    expect(
      screen.queryByRole('button', { name: /dykt|mikrofon|głos/i }),
    ).not.toBeInTheDocument();
  });
});
