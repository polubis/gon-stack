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

  it('shows the category as a visible group heading', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();
    await rowOf('Raport');

    const heading = await screen.findByRole('heading', { name: 'Zdrowie' });

    expect(heading).toBeInTheDocument();
    expect(heading).not.toHaveClass('sr-only');
  });

  it('tells the priority without a visible label', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', categoryId: 'health' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.getByText(/^Priorytet: .*, \d+ z 10$/)).toBeInTheDocument();
  });

  it('stacks the key above a plain time on the right', async () => {
    backend.seed([
      task({ id: 't-1', title: 'Raport', key: 'QXT-9', at: '09:30' }),
    ]);
    renderTime();

    const row = await rowOf('Raport');
    const key = row.getByLabelText('Identyfikator zadania: QXT-9');
    const time = row.getByText('09:30');

    expect(time.closest('div')).toBe(key.closest('div'));
    expect(
      key.compareDocumentPosition(time) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows no time for a task without one', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', at: null })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.queryByText(/^\d{2}:\d{2}$/)).toBeNull();
  });

  it('keeps the title alone in its column', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', at: '09:30' })]);
    renderTime();

    const row = await rowOf('Raport');
    const title = row.getByRole('button', {
      name: 'Szczegóły zadania: Raport',
    });

    expect(title.parentElement!.textContent).toBe('Raport');
  });

  it('keeps the status for screen readers only', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.getByText('Status: 1/3 Do zrobienia')).toHaveClass('sr-only');
    expect(row.queryByText('1/3 Do zrobienia')).toBeNull();
  });

  it('shows the key at the end of the row', async () => {
    backend.seed([task({ id: 't-1', title: 'Raport', key: 'QXT-9' })]);
    renderTime();

    const row = await rowOf('Raport');

    expect(row.getByLabelText('Identyfikator zadania: QXT-9')).toBeVisible();
  });
});
