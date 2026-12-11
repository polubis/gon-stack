import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend } from './time-backend';

setupTimeBackend();

describe('time add trigger', () => {
  it('shows a add-edit icon, not a plus, on every add button', async () => {
    renderTime();
    await screen.findByRole('heading', { name: 'Brak zadań' });

    const triggers = screen.getAllByRole('button', { name: /^Dodaj$/ });

    expect(triggers.length).toBeGreaterThan(0);
    for (const trigger of triggers) {
      expect(trigger.querySelector('svg[data-icon="add-edit"]')).not.toBeNull();
      expect(trigger.querySelector('svg.lucide-plus')).toBeNull();
    }
  });
});
