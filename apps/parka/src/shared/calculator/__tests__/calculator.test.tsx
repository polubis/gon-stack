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

describe('calculator on a number field', () => {
  it('inserts the computed result into the field', async () => {
    render(<Form />);

    await open();
    await userEvent.type(screen.getByLabelText('Działanie'), '12,5*3+4');
    expect(screen.getByRole('status')).toHaveTextContent('= 41,5');
    await userEvent.click(screen.getByRole('button', { name: 'Wstaw' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Kwota')).toHaveValue('41.5');
  });

  it('inserts the result typed on the on-screen keypad', async () => {
    render(<Form />);

    await open();
    for (const key of ['9', '×', '3']) {
      await userEvent.click(screen.getByRole('button', { name: key }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'Wstaw' }));

    expect(screen.getByLabelText('Kwota')).toHaveValue('27');
  });

  it('starts from the current value of the field', async () => {
    render(<Form initial={20} />);

    await open();

    expect(screen.getByLabelText('Działanie')).toHaveValue('20');
  });

  it('confirms with Enter twice and closes with Esc without changes', async () => {
    render(<Form initial={5} />);

    await open();
    await userEvent.type(screen.getByLabelText('Działanie'), '*2{Enter}');
    expect(screen.getByLabelText('Działanie')).toHaveValue('10');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByLabelText('Kwota')).toHaveValue('10');

    await open();
    await userEvent.type(screen.getByLabelText('Działanie'), '+1');
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Kwota')).toHaveValue('10');
  });

  it('blocks inserting an incomplete or negative result', async () => {
    render(<Form />);

    await open();
    await userEvent.type(screen.getByLabelText('Działanie'), '2+');
    expect(screen.getByRole('button', { name: 'Wstaw' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Działanie'), '-9');

    expect(screen.getByRole('status')).toHaveTextContent('wynik ujemny');
    expect(screen.getByRole('button', { name: 'Wstaw' })).toBeDisabled();
  });

  it('rounds the result on an integer field', async () => {
    render(<Form integer />);

    await open();
    await userEvent.type(screen.getByLabelText('Działanie'), '15/2');
    await userEvent.click(screen.getByRole('button', { name: 'Wstaw' }));

    expect(screen.getByLabelText('Kwota')).toHaveValue('8');
  });

  it('is not offered on a read-only field', () => {
    render(<Form readOnly />);

    expect(screen.queryByRole('button', { name: /Kalkulator/ })).toBeNull();
  });
});
