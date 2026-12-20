import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

describe('task listing row', () => {
  it('names the category under the title', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();

    const day = within(
      await screen.findByRole('region', { name: 'Zadania na dziś' }),
    );
    const row = within(
      (
        await day.findByRole('button', { name: 'Szczegóły zadania: Raport' })
      ).closest('li')!,
    );

    expect(await row.findByText('Zdrowie')).toBeVisible();
  });
});
