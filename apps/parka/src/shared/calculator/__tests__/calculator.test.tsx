import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Field } from '@/shared/ui/controls';
import { NumberInput } from '@/shared/ui/number-input';

const Form = ({
  initial = 0,
  integer = false,
  readOnly = false,
}: {
  initial?: number;
  integer?: boolean;
  readOnly?: boolean;
}) => {
  const [value, setValue] = useState(initial);
  return (
    <Field label="Kwota">
      <NumberInput
        integer={integer}
        readOnly={readOnly}
        value={value}
        onValueChange={setValue}
      />
    </Field>
  );
};

const open = () =>
  userEvent.click(screen.getByRole('button', { name: 'Kalkulator: Kwota' }));

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

const press = async (...keys: string[]) => {
  for (const key of keys) {
    await userEvent.click(screen.getByRole('button', { name: key }));
  }
};

describe('calculator on a number field', () => {
  it('inserts the result built on the on-screen keypad', async () => {
    render(<Form />);

    await open();
    await press('1', '2', ',', '5', '×', '3', '+', '4');
    expect(screen.getByRole('status')).toHaveTextContent('= 41,5');
    await userEvent.click(screen.getByRole('button', { name: 'Wstaw' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Kwota')).toHaveValue('41.5');
  });

  it('does not focus the expression field on open', async () => {
    render(<Form />);

    await open();

    expect(screen.getByLabelText('Działanie')).not.toHaveFocus();
  });

  it('ignores typing in the expression field', async () => {
    render(<Form initial={20} />);

    await open();
    const field = screen.getByLabelText('Działanie');
    await userEvent.type(field, '*3+9');

    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveValue('20');
  });

  it('starts from the current value of the field', async () => {
    render(<Form initial={20} />);

    await open();

    expect(screen.getByLabelText('Działanie')).toHaveValue('20');
  });

  it('edits with backspace and clear keys and closes with Esc without changes', async () => {
    render(<Form initial={5} />);

    await open();
    await press('×', '2', 'Usuń znak', '3', '=');
    expect(screen.getByLabelText('Działanie')).toHaveValue('15');
    await press('Skasuj wszystko');
    expect(screen.getByLabelText('Działanie')).toHaveValue('');
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Kwota')).toHaveValue('5');
  });

  it('blocks inserting an incomplete or negative result', async () => {
    render(<Form />);

    await open();
    await press('2', '+');
    expect(screen.getByRole('button', { name: 'Wstaw' })).toBeDisabled();
    await press('−', '9');

    expect(screen.getByRole('status')).toHaveTextContent('wynik ujemny');
    expect(screen.getByRole('button', { name: 'Wstaw' })).toBeDisabled();
  });

  it('rounds the result on an integer field', async () => {
    render(<Form integer />);

    await open();
    await press('1', '5', '÷', '2');
    await userEvent.click(screen.getByRole('button', { name: 'Wstaw' }));

    expect(screen.getByLabelText('Kwota')).toHaveValue('8');
  });

  it('is not offered on a read-only field', () => {
    render(<Form readOnly />);

    expect(screen.queryByRole('button', { name: /Kalkulator/ })).toBeNull();
  });
});
