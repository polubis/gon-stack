import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, template } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

describe('task templates', () => {
  it('shows an empty state with the way to add the first template', async () => {
    renderTime('day', undefined, '&modal=templates');

    const list = within(
      await screen.findByRole('dialog', { name: 'Szablony' }),
    );

    expect(await list.findByText('Nie masz jeszcze szablonów')).toBeVisible();
    expect(list.getByRole('button', { name: 'Dodaj' })).toBeVisible();
  });

  it('lists the saved templates', async () => {
    backend.seedTemplates([template()]);
    renderTime('day', undefined, '&modal=templates');

    const list = within(
      await screen.findByRole('dialog', { name: 'Szablony' }),
    );

    expect(
      await list.findByRole('button', {
        name: /^Edytuj szablon Cotygodniowy raport/,
      }),
    ).toHaveAccessibleName('Edytuj szablon Cotygodniowy raport Praca · 09:30');
  });

  it('saves a new template and shows it in the list', async () => {
    const user = userEvent.setup();
    renderTime('day', undefined, '&modal=templates');
    const list = within(
      await screen.findByRole('dialog', { name: 'Szablony' }),
    );
    await user.click(await list.findByRole('button', { name: 'Dodaj' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy szablon' }),
    );

    await user.type(form.getByLabelText('Nazwa'), 'Wizyta kontrolna');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', {
        name: /^Edytuj szablon Wizyta kontrolna/,
      }),
    ).toBeVisible();
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({
      title: 'Wizyta kontrolna',
      description: null,
      at: null,
    });
  });

  it('refuses a template without a name', async () => {
    const user = userEvent.setup();
    renderTime('day', undefined, '&modal=template-new');
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy szablon' }),
    );

    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj nazwę szablonu.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('edits a template', async () => {
    const user = userEvent.setup();
    backend.seedTemplates([template()]);
    renderTime('day', undefined, '&modal=templates');
    await user.click(
      await screen.findByRole('button', {
        name: /^Edytuj szablon Cotygodniowy raport/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj szablon' }),
    );

    const name = form.getByLabelText('Nazwa');
    await user.clear(name);
    await user.type(name, 'Raport kwartalny');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    expect(
      await screen.findByRole('button', {
        name: /^Edytuj szablon Raport kwartalny/,
      }),
    ).toBeVisible();
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({
      id: 'tpl-1',
      title: 'Raport kwartalny',
      at: '09:30',
    });
  });

  it('prefills the new task form from a picked template', async () => {
    const user = userEvent.setup();
    backend.seedTemplates([template()]);
    renderTime('day', undefined, '&modal=task-new');
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowe zadanie' }),
    );

    const picker = await form.findByRole('combobox', { name: /Szablon/ });
    await waitFor(() => expect(picker).toBeEnabled());
    await user.click(picker);
    await user.click(
      await screen.findByRole('option', { name: 'Cotygodniowy raport' }),
    );

    expect(form.getByLabelText('Nazwa')).toHaveValue('Cotygodniowy raport');
    expect(form.getByLabelText('Godzina')).toHaveValue('09:30');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));
    await screen.findByText('Cotygodniowy raport');
    const [write] = backend.writes();
    expect(write!.body).toMatchObject({
      title: 'Cotygodniowy raport',
      description: 'Zebrać liczby z tygodnia',
      categoryId: 'work',
      priorityId: 'high',
      at: '09:30',
    });
  });

  it('opens the templates list over the task form from the manage link', async () => {
    const user = userEvent.setup();
    renderTime('day', undefined, '&modal=task-new');
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowe zadanie' }),
    );

    await user.click(
      await form.findByRole('button', { name: 'Zarządzaj szablonami' }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Szablony' }),
    ).toBeVisible();
  });

  // Last: closing its stacked dialogs steps history back after the test ends.
  it('deletes a template only after confirmation', async () => {
    const user = userEvent.setup();
    backend.seedTemplates([template()]);
    renderTime('day', undefined, '&modal=templates');
    await user.click(
      await screen.findByRole('button', {
        name: /^Edytuj szablon Cotygodniowy raport/,
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj szablon' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć szablon?' }),
    );
    expect(backend.writes()).toHaveLength(0);
    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    expect(
      screen.queryByRole('button', {
        name: /^Edytuj szablon Cotygodniowy raport/,
      }),
    ).toBeNull();
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Edytuj szablon' }),
      ).toBeNull(),
    );
    expect(backend.writes()).toHaveLength(1);
  });
});
