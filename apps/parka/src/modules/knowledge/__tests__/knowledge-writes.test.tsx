import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const seed = () => {
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', name: 'SQL', position: 1 }),
    catalog({ id: 'k-go', name: 'Go', position: 2 }),
  ];
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', doneCount: 1 }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, studyDay: '2026-10-21' }),
    topic({ id: 't-3', title: 'Zaległy temat', position: 2, studyDay: null }),
    topic({
      id: 't-sql',
      catalogId: 'k-sql',
      title: 'Joiny',
      reelCount: 2,
      doneCount: 2,
      studyDay: '2026-11-05',
    }),
    topic({ id: 't-go', catalogId: 'k-go', title: 'Gorutyny', reelCount: 0 }),
  ];
};

const row = async (title: string) =>
  within((await screen.findByText(title)).closest('li')!);

describe('knowledge writes', () => {
  const addTopic = async (
    user: ReturnType<typeof userEvent.setup>,
    title: string,
  ) => {
    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Lekcja N' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    );
    await user.type(form.getByLabelText(/Tytuł/), title);
    await user.click(form.getByRole('button', { name: 'Dodaj' }));
  };

  it('shows a created topic at once, then keeps it with the server id', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.writeDelayMs = 100;
    renderKnowledge();

    await addTopic(user, 'Conditionals');

    // The row is re-created when the server id replaces the temp one: query and assert in one retry.
    await waitFor(() => expect(screen.getByText('Conditionals')).toBeVisible());
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      title: 'Conditionals',
      catalogId: 'k-en',
      studyDay: '2026-10-20',
    });
    await waitFor(() => expect(backend.state.topics).toHaveLength(6));
    await waitFor(() => expect(screen.getByText('Conditionals')).toBeVisible());
  });

  it('rolls a created topic back and shows an error toast with retry', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();

    await addTopic(user, 'Conditionals');

    expect(await screen.findByText('Nie udało się dodać lekcji')).toBeVisible();
    expect(screen.getByText('KNOWLEDGE_TOPIC_CREATE_FAILED')).toBeVisible();
    expect(screen.getByText('Database unavailable')).toBeVisible();
    expect(screen.queryByText('Conditionals')).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });

  it('asks before deleting and removes the topic at once', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Idiomy' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Usuń lekcję: Idiomy' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Usunąć lekcję?' }),
    );
    expect(backend.writes()).toHaveLength(0);
    await user.click(dialog.getByRole('button', { name: 'Usuń' }));

    await waitFor(() => expect(screen.queryByText('Idiomy')).toBeNull());
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.method).toBe('DELETE');
  });

  it('brings a deleted topic back when the server refuses', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Idiomy' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Usuń lekcję: Idiomy' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Usunąć lekcję?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Usuń' }));

    expect(
      await screen.findByText('Nie udało się usunąć lekcji'),
    ).toBeVisible();
    expect(await screen.findByText('Idiomy')).toBeVisible();
  });

  it('offers no structure buttons beside the topics heading', async () => {
    seed();
    renderKnowledge();

    await screen.findByRole('heading', { name: 'Lekcje' });
    for (const name of ['Kategorie', 'Katalogi', 'Tagi'])
      expect(screen.queryByRole('button', { name })).toBeNull();
  });

  it('adds a category from the list opened by the add menu', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Kategorie' }),
    );
    const list = within(
      await screen.findByRole('dialog', { name: 'Kategorie' }),
    );
    await user.click(list.getByRole('button', { name: 'Dodaj' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowa kategoria' }),
    );
    await user.type(form.getByLabelText(/Nazwa/), 'Nauka');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', { name: 'Edytuj kategorię: Nauka' }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({ name: 'Nauka' });
  });

  it.each([
    ['Zarządzaj katalogami', 'Katalogi'],
    ['Zarządzaj tagami', 'Tagi'],
  ])('opens the list behind "%s" over the topic form', async (link, title) => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Lekcja N' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    );

    await user.click(form.getByRole('button', { name: link }));

    expect(await screen.findByRole('dialog', { name: title })).toBeVisible();
    expect(
      new URLSearchParams(window.location.search).getAll('modal').length,
    ).toBe(2);
  });

  it('refuses an empty title with a message and sends nothing', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Lekcja N' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj tytuł lekcji.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });
});

describe('topic moved to today', () => {
  it('offers the move on a topic planned for another day', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const idioms = await row('Idiomy');

    await user.click(idioms.getByRole('button', { name: 'Więcej: Idiomy' }));

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj lekcję: Idiomy',
      }),
    ).toBeVisible();
  });

  it('offers the move on a backlog topic', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const lagging = await row('Zaległy temat');

    await user.click(
      lagging.getByRole('button', { name: 'Więcej: Zaległy temat' }),
    );

    expect(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj lekcję: Zaległy temat',
      }),
    ).toBeVisible();
  });

  it('hides the move on a topic planned for today', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.topics = [
      topic({ id: 't-1', title: 'Dzisiejszy', studyDay: '2026-10-20' }),
    ];
    renderKnowledge();
    const today = await row('Dzisiejszy');

    await user.click(today.getByRole('button', { name: 'Więcej: Dzisiejszy' }));

    expect(
      await screen.findByRole('menuitem', { name: /Edytuj lekcję/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Przenieś na dzisiaj/ }),
    ).toBeNull();
  });
});
