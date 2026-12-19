import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

const rowOf = async (title: string) => {
  const day = within(
    await screen.findByRole('region', { name: 'Zadania na dziś' }),
  );
  return within(
    (
      await day.findByRole('button', { name: `Szczegóły zadania: ${title}` })
    ).closest('li')!,
  );
};

describe('task listing row', () => {
  it('shows no category name under the title', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.queryByText('Zdrowie')).toBeNull();
  });

  it('keeps the category as a group for screen readers', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();
    await rowOf('Raport');

    expect(
      await screen.findByRole('heading', { name: 'Zdrowie' }),
    ).toBeInTheDocument();
  });

  it('tells the priority without a visible label', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.getByText(/^Priorytet: .*, \d+ z 10$/)).toBeInTheDocument();
  });

  it('shows the key at the end of the row', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', key: 'QXT-9' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.getByLabelText('Identyfikator zadania: QXT-9')).toBeVisible();
  });
});
