import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend } from './time-backend';

setupTimeBackend();

afterEach(() => vi.useRealTimers());

const ready = async () => {
  renderTime();
  await screen.findByRole('heading', { name: 'Brak zadań' });
};

describe('time keyboard shortcuts', () => {
  it('N opens the new task form', async () => {
    const user = userEvent.setup();
    await ready();

    await user.keyboard('n');

    expect(
      await screen.findByRole('dialog', { name: 'Nowe zadanie' }),
    ).toBeVisible();
  });

  it('C opens the new recurring task form', async () => {
    const user = userEvent.setup();
    await ready();

    await user.keyboard('c');

    expect(
      await screen.findByRole('switch', { name: 'Powtarzaj' }),
    ).toBeChecked();
  });

  it('does nothing while typing in a field', async () => {
    const user = userEvent.setup();
    await ready();
    const field = document.createElement('textarea');
    document.body.append(field);

    field.focus();
    await user.keyboard('nc');

    expect(screen.queryByRole('dialog')).toBeNull();
    field.remove();
  });
});
