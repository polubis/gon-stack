import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend } from './time-backend';

setupTimeBackend();

const triggers = () => screen.getAllByRole('button', { name: /^Dodaj$/ });

describe('time add trigger', () => {
  it('shows a add-edit icon, not a plus, on every add button', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    expect(triggers().length).toBeGreaterThan(0);
    for (const trigger of triggers()) {
      expect(trigger.querySelector('svg[data-icon="add-edit"]')).not.toBeNull();
      expect(trigger.querySelector('svg.lucide-plus')).toBeNull();
    }
  });

  it('opens the add menu from the keyboard', async () => {
    const user = userEvent.setup();
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    triggers()[0]!.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('menu', { name: 'Dodaj' })).toBeVisible();
  });

  it('closes the add menu on Escape and keeps the trigger reachable', async () => {
    const user = userEvent.setup();
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });
    await user.click(triggers()[0]!);
    await screen.findByRole('menu', { name: 'Dodaj' });

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu', { name: 'Dodaj' })).toBeNull();
    expect(triggers()[0]).toBeVisible();
  });
});
