import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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

describe('knowledge screen', () => {
  it('shows finished against unfinished topics of the first catalog', async () => {
    seed();
    renderKnowledge();

    expect(await screen.findByText('0 z 3')).toBeVisible();
    expect(
      screen.getByText('Nieukończone').nextElementSibling,
    ).toHaveTextContent('3');
    // Flat list: no category or catalog section, just the topics.
    expect(await screen.findByText('Phrasal verbs')).toBeVisible();
    expect(screen.getByText('Idiomy')).toBeVisible();
    // Any study day, dated or not, is listed; other catalogs stay out.
    expect(screen.getByText('Zaległy temat')).toBeVisible();
    expect(screen.queryByRole('region', { name: /^Katalog:/ })).toBeNull();
    expect(screen.queryByRole('region', { name: /^Kategoria:/ })).toBeNull();
    expect(screen.queryByRole('heading', { level: 4 })).toBeNull();
    expect(screen.queryByText('Joiny')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Zakres czasu' })).toBeNull();
  });

  it('shows x/y reels and a progress bar on a topic', async () => {
    seed();
    renderKnowledge();

    const phrasal = await row('Phrasal verbs');

    expect(phrasal.getByText('1/4 rolek')).toBeVisible();
    expect(
      phrasal.getByRole('progressbar', {
        name: 'Postęp tematu: Phrasal verbs',
      }),
    ).toHaveAttribute('aria-valuenow', '25');
  });

  it('resets the progress of a topic after a confirmation', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const phrasal = await row('Phrasal verbs');

    await user.click(
      phrasal.getByRole('button', { name: 'Więcej: Phrasal verbs' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Resetuj postęp tematu: Phrasal verbs',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Zresetować postęp?')).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Resetuj' }));

    expect(await phrasal.findByText('0/4 rolek')).toBeVisible();
    await user.click(
      phrasal.getByRole('button', { name: 'Więcej: Phrasal verbs' }),
    );
    expect(
      await screen.findByRole('menuitem', { name: /Edytuj temat/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Resetuj postęp tematu/ }),
    ).toBeNull();
  });

  it('keeps the progress when the reset is cancelled', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const phrasal = await row('Phrasal verbs');

    await user.click(
      phrasal.getByRole('button', { name: 'Więcej: Phrasal verbs' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Resetuj postęp tematu: Phrasal verbs',
      }),
    );
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Anuluj',
      }),
    );

    expect(phrasal.getByText('1/4 rolek')).toBeVisible();
  });

  it('offers no reset on an untouched topic', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const idioms = await row('Idiomy');

    await user.click(idioms.getByRole('button', { name: 'Więcej: Idiomy' }));

    expect(
      await screen.findByRole('menuitem', { name: /Edytuj temat/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Resetuj postęp tematu/ }),
    ).toBeNull();
  });

  it('steps to the next catalog and round to the first, arrows never disabled', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');
    const next = screen.getByRole('button', { name: 'Następny katalog' });

    await user.click(next);
    expect(await screen.findByText('Joiny')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
    await user.click(next);
    expect(await screen.findByText('Gorutyny')).toBeVisible();
    await user.click(next);

    expect(await screen.findByText('Phrasal verbs')).toBeVisible();
    expect(next).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Poprzedni katalog' }),
    ).toBeEnabled();
  });

  it('steps back from the first catalog to the last', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(screen.getByRole('button', { name: 'Poprzedni katalog' }));

    expect(await screen.findByText('Gorutyny')).toBeVisible();
  });

  it('picks a catalog from the list', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(
      screen.getByRole('button', { name: /Wybierz katalog: Angielski/ }),
    );
    await user.click(await screen.findByRole('button', { name: 'SQL' }));

    expect(await screen.findByText('Joiny')).toBeVisible();
    expect(window.location.search).toContain('catalog=k-sql');
  });

  it('counts only the picked catalog in the summary', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    expect(await screen.findByText('0 z 3')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następny katalog' }));

    expect(await screen.findByText('1 z 1')).toBeVisible();
    expect(screen.queryByText('0 z 3')).toBeNull();
  });

  it('restores the picked catalog from the URL', async () => {
    seed();
    renderKnowledge('?catalog=k-sql');

    expect(await screen.findByText('Joiny')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
  });

  it('moves to the next catalog on a swipe left and back on a swipe right', async () => {
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');
    const area = screen.getByRole('main');
    const swipe = (dx: number) => {
      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchEnd(area, {
        changedTouches: [{ clientX: 200 + dx, clientY: 100 }],
      });
    };

    swipe(-400);
    expect(await screen.findByText('Joiny')).toBeVisible();
    swipe(400);

    expect(await screen.findByText('Phrasal verbs')).toBeVisible();
  });

  it('previews the next catalog topics while dragging left', async () => {
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');
    const area = screen.getByRole('main');

    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(area, { touches: [{ clientX: 200, clientY: 100 }] });

    expect(screen.getByText('Joiny')).toBeInTheDocument();
  });

  it('previews the next catalog own summary, not a copy of the current one', async () => {
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');
    const area = screen.getByRole('main');

    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchMove(area, { touches: [{ clientX: 200, clientY: 100 }] });

    expect(screen.getAllByText('0 z 3')).toHaveLength(1);
    expect(screen.getByText('1 z 1')).toBeInTheDocument();
  });

  it('opens the backlog with undated topics and the count on its button', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Backlog, tematów: 1' }),
    );

    const dialog = within(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    );
    expect(dialog.getByText('Zaległy temat')).toBeVisible();
    // Topics of many catalogs: one plain heading per catalog, no category level.
    expect(
      dialog.getByRole('region', { name: 'Katalog: Angielski' }),
    ).toBeVisible();
    expect(dialog.queryByRole('region', { name: /^Kategoria:/ })).toBeNull();
  });

  it('clears filters from an empty backlog that names them', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge('?q=zzz');
    await screen.findByRole('heading', { name: 'Brak wyników dla „zzz”' });

    await user.click(await screen.findByRole('button', { name: /^Backlog/ }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    );
    expect(dialog.getByText('Brak wyników dla „zzz”.')).toBeVisible();
    await user.click(dialog.getByRole('button', { name: 'Wyczyść filtry' }));

    expect(await dialog.findByText('Zaległy temat')).toBeVisible();
  });

  it('counts the filtered backlog and offers to reset the filters in it', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge('?q=Zaległy');
    await user.click(
      await screen.findByRole('button', { name: 'Backlog, tematów: 1' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    );

    expect(dialog.getByRole('note')).toHaveTextContent(
      'Backlog zawężają filtry: „Zaległy”',
    );
    await user.click(dialog.getByRole('button', { name: 'Resetuj filtry' }));

    expect(dialog.queryByRole('note')).toBeNull();
  });

  it('keeps only key info on a row and no duplicate add button', async () => {
    seed();
    renderKnowledge();
    const phrasal = await row('Phrasal verbs');

    expect(phrasal.getByText('1/4 rolek')).toBeVisible();
    expect(
      phrasal.queryByRole('button', { name: /Edytuj|Usuń|Resetuj/ }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: /^Dodaj temat do katalogu/ }),
    ).toBeNull();
  });

  it('starts the course with a click on the topic', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: /^Phrasal verbs, rolki 1\/4/ }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Phrasal verbs' }),
    ).toBeVisible();
    expect(window.location.search).toContain(
      encodeURIComponent('knowledge:reel-viewer?topic=t-1'),
    );
  });

  it('offers the demo course on an empty account and reloads after it', async () => {
    const user = userEvent.setup();
    backend.state.categories = [];
    backend.state.catalogs = [];
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Wczytaj kurs demo' }),
    );

    expect(await screen.findByText('Lekcja 1')).toBeVisible();
    expect(backend.writes()[0]?.url).toContain('/api/knowledge/demo/');
  });

  it('shows an error state with retry when the load fails', async () => {
    const user = userEvent.setup();
    backend.state.failReads = true;
    renderKnowledge();

    expect(
      await screen.findByText('Nie udało się wczytać wiedzy'),
    ).toBeVisible();
    expect(screen.getByText('KNOWLEDGE_LOAD')).toBeVisible();
    backend.state.failReads = false;
    seed();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await screen.findByText('Phrasal verbs')).toBeVisible();
  });
});

describe('knowledge filters', () => {
  it('switches the catalog from the filters panel like the main picker', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.click(drawer.getByRole('button', { name: /Wybierz katalog: / }));
    await user.click(await screen.findByRole('button', { name: 'Go' }));

    expect(
      drawer.getByRole('button', { name: 'Pokaż tematy: 1' }),
    ).toBeVisible();
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));
    expect(await screen.findByText('Gorutyny')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
  });

  it('narrows the list by phrase and names it in the empty message', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.type(
      drawer.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'idio',
    );
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();

    await user.click(
      screen.getByRole('button', { name: /Filtry, aktywne: 1/ }),
    );
    const again = within(await screen.findByRole('dialog', { name: /Filtry/ }));
    await user.clear(
      again.getByRole('searchbox', { name: 'Szukaj w tematach' }),
    );
    await user.type(
      again.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'zzz',
    );
    await user.click(again.getByRole('button', { name: /Pokaż tematy/ }));

    expect(await screen.findByText('Brak wyników dla „zzz”')).toBeVisible();
  });

  it('keeps the filters after leaving the view and after a reload', async () => {
    const user = userEvent.setup();
    seed();
    const first = renderKnowledge();
    await screen.findByText('Phrasal verbs');
    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.type(
      drawer.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'idio',
    );
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));
    await screen.findByText('Idiomy');
    first.unmount();

    // Back on the view with a clean URL: the choice is still there.
    renderKnowledge();

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
    expect(
      screen.getByRole('button', { name: /Filtry, aktywne: 1/ }),
    ).toBeInTheDocument();
  });

  it('filters by progress through the URL params', async () => {
    seed();
    renderKnowledge('?progress=untouched');

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
  });
});

describe('long topic list', () => {
  it('folds extra topics behind a button that opens all of them in a modal', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.topics = Array.from({ length: 8 }, (_, i) =>
      topic({ id: `t-${i}`, title: `Temat ${i + 1}`, position: i }),
    );
    renderKnowledge();

    expect(await screen.findByText('Temat 6')).toBeVisible();
    expect(screen.queryByText('Temat 7')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }));

    const dialog = within(
      await screen.findByRole('dialog', { name: 'Tematy' }),
    );
    expect(dialog.getByText('Temat 8')).toBeVisible();
    expect(
      dialog.queryByRole('button', { name: /Pokaż wszystkie/ }),
    ).toBeNull();
  });
});

describe('knowledge writes', () => {
  const addTopic = async (
    user: ReturnType<typeof userEvent.setup>,
    title: string,
  ) => {
    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Temat' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy temat' }),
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

    expect(await screen.findByText('Conditionals')).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      title: 'Conditionals',
      catalogId: 'k-en',
      studyDay: '2026-10-20',
    });
    await waitFor(() => expect(backend.state.topics).toHaveLength(6));
    expect(screen.getByText('Conditionals')).toBeVisible();
  });

  it('rolls a created topic back and shows an error toast with retry', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();

    await addTopic(user, 'Conditionals');

    expect(await screen.findByText('Nie udało się dodać tematu')).toBeVisible();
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
      await screen.findByRole('menuitem', { name: 'Usuń temat: Idiomy' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Usunąć temat?' }),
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
      await screen.findByRole('menuitem', { name: 'Usuń temat: Idiomy' }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Usunąć temat?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Usuń' }));

    expect(
      await screen.findByText('Nie udało się usunąć tematu'),
    ).toBeVisible();
    expect(await screen.findByText('Idiomy')).toBeVisible();
  });

  it('offers no structure buttons beside the topics heading', async () => {
    seed();
    renderKnowledge();

    await screen.findByRole('heading', { name: 'Tematy' });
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
    await user.click(await screen.findByRole('menuitem', { name: 'Temat' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy temat' }),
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
    await user.click(await screen.findByRole('menuitem', { name: 'Temat' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy temat' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj tytuł tematu.')).toBeVisible();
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
        name: 'Przenieś na dzisiaj temat: Idiomy',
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
        name: 'Przenieś na dzisiaj temat: Zaległy temat',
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
      await screen.findByRole('menuitem', { name: /Edytuj temat/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Przenieś na dzisiaj/ }),
    ).toBeNull();
  });
});

describe('knowledge screen while opening', () => {
  it('shows a placeholder instead of "no catalogs" until catalogs load', async () => {
    seed();
    renderKnowledge();

    const picker = screen.getByRole('button', { name: /Wybierz katalog/ });
    expect(picker).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Brak katalogów')).toBeNull();
    expect(screen.queryByText('Brak tematów w tym katalogu')).toBeNull();

    await waitFor(() => expect(picker).toHaveAttribute('aria-busy', 'false'));
    expect(picker).toHaveTextContent('Angielski');
  });
});
