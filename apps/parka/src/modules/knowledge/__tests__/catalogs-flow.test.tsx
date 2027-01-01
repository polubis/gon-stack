import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge, openList } from './render-knowledge';
import { catalog, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => {
  vi.useRealTimers();
  document.body.style.pointerEvents = '';
});

const seed = () => {
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', name: 'SQL', categoryId: null, position: 1 }),
  ];
  backend.state.topics = [topic()];
};

type User = ReturnType<typeof userEvent.setup>;

const openForm = async (user: User, name: RegExp, title: string) => {
  const list = await openList(user, 'Katalogi');
  await user.click(list.getByRole('button', { name }));
  return within(await screen.findByRole('dialog', { name: title }));
};

const addCatalog = async (user: User, name: string) => {
  const list = await openList(user, 'Katalogi');
  await user.click(list.getByRole('button', { name: 'Dodaj' }));
  const form = within(
    await screen.findByRole('dialog', { name: 'Nowy katalog' }),
  );
  if (name) await user.type(form.getByLabelText(/Nazwa/), name);
  await user.click(form.getByRole('button', { name: 'Dodaj' }));
  return form;
};

describe('catalogs management', () => {
  it.each([
    ['Katalogi', 'Dodaj pierwszy katalog.'],
    ['Tagi', 'Dodaj pierwszy tag.'],
    ['Kategorie', 'Dodaj pierwszą kategorię.'],
  ])('%s: invites to add the first item in its gender', async (name, hint) => {
    const user = userEvent.setup();
    backend.state.catalogs = [];
    backend.state.categories = [];
    backend.state.tags = [];
    renderKnowledge();

    const list = await openList(user, name);

    expect(list.getByText(hint)).toBeVisible();
  });

  it('shows each catalog with its category or a note that it has none', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const list = await openList(user, 'Katalogi');

    expect(
      list.getByRole('button', { name: /^Edytuj katalog: Angielski/ }),
    ).toHaveAccessibleName('Edytuj katalog: Angielski Języki');
    expect(
      within(
        list.getByRole('button', { name: /^Edytuj katalog: Angielski/ }),
      ).getByText('Języki'),
    ).toBeVisible();
    expect(
      within(
        list.getByRole('button', { name: /^Edytuj katalog: SQL/ }),
      ).getByText('Bez kategorii'),
    ).toBeVisible();
  });

  it('adds a catalog with a trimmed name and no category by default', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await addCatalog(user, '  Rust  ');

    expect(
      await screen.findByRole('button', { name: /^Edytuj katalog: Rust/ }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      name: 'Rust',
      description: '',
      categoryId: null,
    });
  });

  it('refuses an empty name and sends nothing', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const form = await addCatalog(user, '');

    expect(await form.findByText('Podaj nazwę katalogu.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('edits the name and the description of a catalog', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(user, /^Edytuj katalog: SQL/, 'Edytuj katalog');

    const name = form.getByRole('textbox', { name: /Nazwa/ });
    await user.clear(name);
    await user.type(name, 'PostgreSQL');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    expect(
      await screen.findByRole('button', {
        name: /^Edytuj katalog: PostgreSQL/,
      }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      method: 'PUT',
      body: { name: 'PostgreSQL' },
    });
  });

  it('shows the category a catalog belongs to in its form', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      /^Edytuj katalog: Angielski/,
      'Edytuj katalog',
    );

    expect(form.getByRole('combobox', { name: 'Kategoria' })).toHaveTextContent(
      'Języki',
    );
  });

  it('warns that deleting a catalog takes its topics and asks first', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      /^Edytuj katalog: Angielski/,
      'Edytuj katalog',
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));

    const confirm = await screen.findByRole('dialog', {
      name: 'Usunąć katalog?',
    });
    expect(confirm).toHaveAccessibleDescription(
      /Angielski” zostanie usunięty razem ze wszystkimi lekcjami i rolkami/,
    );
    expect(backend.writes()).toHaveLength(0);
  });

  it('removes the catalog with its topics after the confirmation', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openForm(
      user,
      /^Edytuj katalog: Angielski/,
      'Edytuj katalog',
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć katalog?' }),
      ).getByRole('button', { name: 'Usuń' }),
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /^Edytuj katalog: Angielski/ }),
      ).toBeNull(),
    );
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.method).toBe('DELETE');
  });

  it('brings the catalog back when the server refuses to delete it', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();
    const form = await openForm(user, /^Edytuj katalog: SQL/, 'Edytuj katalog');
    await user.click(form.getByRole('button', { name: 'Usuń' }));

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć katalog?' }),
      ).getByRole('button', { name: 'Usuń' }),
    );

    expect(
      await screen.findByText('Nie udało się usunąć katalogu'),
    ).toBeVisible();
  });
});
