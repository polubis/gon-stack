import { http, HttpResponse } from 'msw';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { dayLabel } from '@/shared/date/date';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openList, renderKnowledge } from './render-knowledge';
import {
  TODAY,
  catalog,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';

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

/** Headline of a summary card; the statistics bars repeat the same figures. */
const HEADLINE = { selector: 'p' };

const row = async (title: string) =>
  within((await screen.findByText(title)).closest('li')!);

describe('knowledge screen', () => {
  it('shows the reel progress of the first catalog, partly read topics included', async () => {
    seed();
    renderKnowledge();

    expect(await screen.findByText('1 z 12', HEADLINE)).toBeVisible();
    expect(
      screen.getByRole('progressbar', {
        name: 'Ukończono 8% rolek (1 z 12)',
      }),
    ).toBeVisible();
    expect(screen.getByText('Wszystkie').nextElementSibling).toHaveTextContent(
      '12',
    );
    expect(
      screen.getByText('Nieukończone').nextElementSibling,
    ).toHaveTextContent('11');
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

    expect(
      phrasal.getByRole('button', { name: /^Phrasal verbs/ }),
    ).toHaveAccessibleName(`Phrasal verbs 1/4 rolek ${dayLabel(TODAY)}`);
    expect(phrasal.getByText('1/4 rolek')).toBeVisible();
    expect(
      phrasal.getByRole('progressbar', {
        name: 'Postęp lekcji: Phrasal verbs',
        hidden: true,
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
        name: 'Resetuj postęp lekcji: Phrasal verbs',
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
      await screen.findByRole('menuitem', { name: /Edytuj lekcję/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Resetuj postęp lekcji/ }),
    ).toBeNull();
  });

  it('marks all reels of a topic read from its menu', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const phrasal = await row('Phrasal verbs');
    const more = { name: 'Więcej: Phrasal verbs' };
    const markAll = {
      name: 'Oznacz jako przeczytane wszystkie rolki lekcji: Phrasal verbs',
    };

    await user.click(phrasal.getByRole('button', more));
    await user.click(await screen.findByRole('menuitem', markAll));

    expect(await phrasal.findByText('4/4 rolek')).toBeVisible();
    await user.click(phrasal.getByRole('button', more));
    await screen.findByRole('menuitem', { name: /Edytuj lekcję/ });
    expect(screen.queryByRole('menuitem', markAll)).toBeNull();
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
        name: 'Resetuj postęp lekcji: Phrasal verbs',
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
      await screen.findByRole('menuitem', { name: /Edytuj lekcję/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: /Resetuj postęp lekcji/ }),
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
    expect(await screen.findByText('1 z 12', HEADLINE)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następny katalog' }));

    expect(await screen.findByText('2 z 2', HEADLINE)).toBeVisible();
    expect(screen.queryByText('1 z 12', HEADLINE)).toBeNull();
  });

  it('shows no progress for a catalog without reels', async () => {
    seed();
    renderKnowledge('?catalog=k-go');

    expect(
      await screen.findByRole('progressbar', {
        name: 'Ukończono 0% rolek (0 z 0)',
      }),
    ).toBeVisible();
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

    expect(screen.getAllByText('1 z 12', HEADLINE)).toHaveLength(1);
    expect(screen.getByText('2 z 2', HEADLINE)).toBeInTheDocument();
  });

  it('opens the backlog with undated topics and the count on its button', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Backlog 1 (liczba lekcji)' }),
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
      await screen.findByRole('button', { name: 'Backlog 1 (liczba lekcji)' }),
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
      screen.queryByRole('button', { name: /^Dodaj lekcję do katalogu/ }),
    ).toBeNull();
  });

  it('starts the course with a click on the topic', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', {
        name: /^Phrasal verbs 1\/4 rolek/,
      }),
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
    expect(
      screen.getByRole('button', {
        name: 'Wybierz katalog: Nie wczytano katalogów',
      }),
    ).toBeDisabled();
    expect(screen.queryByText('Brak katalogów')).toBeNull();
    backend.state.failReads = false;
    seed();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await screen.findByText('Phrasal verbs')).toBeVisible();
  });
});

describe('knowledge screen while opening', () => {
  it('shows a placeholder and disabled controls until catalogs load', async () => {
    seed();
    renderKnowledge();

    const picker = screen.getByRole('group', { name: 'Katalog' });
    const controls = within(picker).getAllByRole('button');
    expect(controls).toHaveLength(3);
    for (const control of controls) expect(control).toBeDisabled();
    expect(
      within(picker).getByRole('button', { name: /Wybierz katalog/ }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Brak katalogów')).toBeNull();
    expect(screen.queryByText('Brak lekcji w tym katalogu')).toBeNull();

    expect(
      await screen.findByRole('button', {
        name: 'Wybierz katalog: Angielski',
      }),
    ).toBeVisible();
  });
});

describe('knowledge screen with nothing to switch', () => {
  const picker = () => screen.getByRole('group', { name: 'Katalog' });
  const openFilters = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const panel = within(await screen.findByRole('dialog', { name: /Filtry/ }));
    return within(panel.getByRole('group', { name: 'Katalog filtrów' }));
  };
  const expectDisabled = (
    scope: ReturnType<typeof within>,
    name: string,
  ): void => {
    for (const label of [
      'Poprzedni katalog',
      `Wybierz katalog: ${name}`,
      'Następny katalog',
    ])
      expect(scope.getByRole('button', { name: label })).toBeDisabled();
  };

  it.each([
    {
      case: 'no catalog',
      catalogs: [],
      name: 'Brak katalogów',
      text: 'Brak katalogów',
    },
    {
      case: 'one catalog',
      catalogs: [catalog()],
      name: 'Angielski',
      text: 'Angielski',
    },
  ])(
    'keeps the controls disabled and the name readable with $case',
    async ({ catalogs, name, text }) => {
      const user = userEvent.setup();
      backend.state.catalogs = catalogs;
      renderKnowledge();

      await waitFor(() => expect(picker()).toHaveTextContent(text));
      expectDisabled(within(picker()), name);
      const field = await openFilters(user);
      expectDisabled(field, name);
    },
  );

  it('enables the controls once a second catalog is added', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    await waitFor(() => expect(picker()).toHaveTextContent('Angielski'));

    const list = await openList(user, 'Katalogi');
    await user.click(list.getByRole('button', { name: 'Dodaj' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowy katalog' }),
    );
    await user.type(form.getByLabelText(/Nazwa/), 'Rust');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', {
        name: 'Następny katalog',
        hidden: true,
      }),
    ).toBeEnabled();
  });
});

describe('load failure without a message', () => {
  it('shows the error with retry when the failure has no message', async () => {
    backend.server.use(
      http.get('/api/knowledge/', () =>
        HttpResponse.json({ code: 500, type: 'internal-server' }),
      ),
    );
    renderKnowledge();

    expect(
      await screen.findByText('Serwer nie podał przyczyny błędu.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeVisible();
  });
});
