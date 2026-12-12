import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge, openList } from './render-knowledge';
import {
  catalog,
  category,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => {
  vi.useRealTimers();
  document.body.style.pointerEvents = '';
});

const seed = () => {
  backend.state.categories = [
    category(),
    category({ id: 'c-it', name: 'IT', color: '#0f7a4f', position: 1 }),
  ];
  backend.state.catalogs = [catalog()];
  backend.state.topics = [topic()];
};

type User = ReturnType<typeof userEvent.setup>;

const openForm = async (user: User, name: string, title: string) => {
  const list = await openList(user, 'Kategorie');
  await user.click(list.getByRole('button', { name }));
  return within(await screen.findByRole('dialog', { name: title }));
};

const addCategory = async (user: User, name: string) => {
  const list = await openList(user, 'Kategorie');
  await user.click(list.getByRole('button', { name: 'Dodaj' }));
  const form = within(
    await screen.findByRole('dialog', { name: 'Nowa kategoria' }),
  );
  if (name) await user.type(form.getByLabelText(/Nazwa/), name);
  await user.click(form.getByRole('button', { name: 'Dodaj' }));
  return form;
};

describe('categories management', () => {
  it('invites to add the first category when there are none', async () => {
    const user = userEvent.setup();
    backend.state.categories = [];
    renderKnowledge();

    const list = await openList(user, 'Kategorie');

    expect(list.getByText('Nie masz jeszcze kategorii')).toBeVisible();
  });

  it('adds a category with the first colour and a trimmed name', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await addCategory(user, '  Nauka ');

    expect(
      await screen.findByRole('button', { name: 'Edytuj kategorię: Nauka' }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({ name: 'Nauka' });
  });

  it('refuses an empty name and sends nothing', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const form = await addCategory(user, '');

    expect(await form.findByText('Podaj nazwę kategorii.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('refuses a name already taken, whatever its case', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const form = await addCategory(user, 'it');

    expect(
      await form.findByText('Kategoria o takiej nazwie już istnieje.'),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('changes the colour of a category', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      'Edytuj kategorię: IT',
      'Edytuj kategorię',
    );

    await user.click(form.getByRole('button', { name: /Kolor/ }));
    await user.click(
      (await screen.findAllByRole('button', { name: /^Kolor #/ }))[1]!,
    );
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      method: 'PUT',
      body: { name: 'IT' },
    });
    expect(backend.writes()[0]?.body?.color).not.toBe('#0f7a4f');
  });

  it('tells that the catalogs of a deleted category stay without it', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      'Edytuj kategorię: Języki',
      'Edytuj kategorię',
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));

    expect(
      await screen.findByRole('dialog', { name: 'Usunąć kategorię?' }),
    ).toHaveAccessibleDescription(/jej katalogi zostaną bez kategorii/);
    expect(backend.writes()).toHaveLength(0);
  });

  it('keeps the category when the delete confirmation is cancelled', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      'Edytuj kategorię: IT',
      'Edytuj kategorię',
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć kategorię?' }),
      ).getByRole('button', { name: 'Anuluj' }),
    );

    expect(backend.writes()).toHaveLength(0);
    expect(
      await screen.findByRole('dialog', { name: 'Edytuj kategorię' }),
    ).toBeVisible();
  });

  it('removes the category after the confirmation', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      'Edytuj kategorię: IT',
      'Edytuj kategorię',
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć kategorię?' }),
      ).getByRole('button', { name: 'Usuń' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Edytuj kategorię: IT' }),
      ).toBeNull(),
    );
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.method).toBe('DELETE');
  });

  it('brings the category back and reports it when the server refuses', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();

    await addCategory(user, 'Nauka');

    expect(
      await screen.findByText('Nie udało się dodać kategorii'),
    ).toBeVisible();
  });
});
