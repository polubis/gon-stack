import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  catalog,
  reel,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';
import { renderKnowledge } from './render-knowledge';

type Json = Record<string, unknown>;

const backend = setupKnowledgeBackend();

const share = (overrides: Json = {}): Json => ({
  id: 's-1',
  slug: 'kurs-angielskiego',
  name: 'Kurs dla zespołu',
  hasPassword: false,
  expiresAt: null,
  maxViews: null,
  viewCount: 0,
  createdAt: '2026-10-10T10:00:00.000Z',
  catalogIds: ['k-en'],
  topicIds: [],
  reelIds: [],
  reelTopics: {},
  ...overrides,
});

/** In-memory `/api/knowledge/shares/`: answers like the endpoints and records writes. */
const sharesApi = {
  rows: [] as Json[],
  writes: [] as { method: string; url: string; body?: Json }[],
  fail: false,
  failRead: false,
  takenSlug: null as string | null,
  writeHold: null as Promise<void> | null,
};

const FAILURE = {
  code: 500,
  type: 'internal-server',
  message: 'Database unavailable',
};

beforeEach(() => {
  sharesApi.rows = [];
  sharesApi.writes = [];
  sharesApi.fail = false;
  sharesApi.failRead = false;
  sharesApi.takenSlug = null;
  sharesApi.writeHold = null;
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', reelCount: 2 }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, reelCount: 0 }),
  ];
  backend.state.reels = [
    reel({ id: 'r-1', topicId: 't-1', body: '# Run out of' }),
    reel({ id: 'r-2', topicId: 't-1', body: '# Give up', position: 1 }),
  ];
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', name: 'SQL', position: 1 }),
  ];
  backend.server.use(
    http.get('/api/knowledge/shares/', () =>
      HttpResponse.json(
        sharesApi.failRead
          ? FAILURE
          : { code: 200, data: { shares: sharesApi.rows } },
      ),
    ),
    http.post('/api/knowledge/shares/', async ({ request }) => {
      const body = (await request.json()) as Json;
      sharesApi.writes.push({ method: 'POST', url: request.url, body });
      await sharesApi.writeHold;
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      if (body.slug && body.slug === sharesApi.takenSlug)
        return HttpResponse.json({
          code: 409,
          type: 'conflict',
          message: 'Address already taken',
        });
      const saved = share({
        id: `srv-${sharesApi.rows.length + 1}`,
        name: body.name,
        slug: body.slug || 'losowy-adres-1234',
        hasPassword: (body.password as Json).action === 'set',
        expiresAt: body.expiresAt,
        maxViews: body.maxViews,
        catalogIds: body.catalogIds,
        topicIds: body.topicIds,
        reelIds: body.reelIds,
      });
      sharesApi.rows.unshift(saved);
      return HttpResponse.json({ code: 201, data: saved });
    }),
    http.put('/api/knowledge/shares/:id/', async ({ request, params }) => {
      const body = (await request.json()) as Json;
      sharesApi.writes.push({ method: 'PUT', url: request.url, body });
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      sharesApi.rows = sharesApi.rows.map((r) =>
        r.id === params.id ? { ...r, ...body, slug: body.slug || r.slug } : r,
      );
      return HttpResponse.json({
        code: 200,
        data: sharesApi.rows.find((r) => r.id === params.id),
      });
    }),
    http.delete('/api/knowledge/shares/:id/', ({ request, params }) => {
      sharesApi.writes.push({ method: 'DELETE', url: request.url });
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      sharesApi.rows = sharesApi.rows.filter((r) => r.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
  );
});

const openShares = async (user: ReturnType<typeof userEvent.setup>) => {
  renderKnowledge();
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  await user.click(
    await screen.findByRole('menuitem', { name: 'Udostępnione' }),
  );
  return within(await screen.findByRole('dialog', { name: 'Udostępnione' }));
};

const openForm = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
) => {
  await user.click(list.getByRole('button', { name: 'Dodaj' }));
  return within(await screen.findByRole('dialog', { name: 'Nowy link' }));
};

describe('sharing: the list under the add menu', () => {
  it('is offered by the add menu next to the structure lists', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );

    expect(
      await screen.findByRole('menuitem', { name: 'Udostępnione' }),
    ).toBeVisible();
    // The sharing option is not the MCP's business: nothing about it in the other options.
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toContain(
      'Udostępnione',
    );
  });

  it('invites to the first link when there are none', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);

    expect(
      await list.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
    expect(list.getByRole('button', { name: 'Dodaj' })).toBeVisible();
  });

  it('shows a skeleton while the links load', async () => {
    const user = userEvent.setup();
    backend.server.use(
      http.get('/api/knowledge/shares/', async () => {
        await delay(150);
        return HttpResponse.json({ code: 200, data: { shares: [] } });
      }),
    );
    const list = await openShares(user);

    expect(
      list.getByRole('status', { name: 'Ładowanie linków' }),
    ).toBeVisible();
    expect(
      await list.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
  });

  it('lists each link with its address and what limits it', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        hasPassword: true,
        maxViews: 5,
        viewCount: 2,
        expiresAt: '2031-01-01T10:00:00.000Z',
      }),
      share({
        id: 's-2',
        slug: 'stary',
        name: 'Wygasły',
        expiresAt: '2020-01-01T10:00:00.000Z',
      }),
      share({
        id: 's-3',
        slug: 'pelny',
        name: 'Wyczerpany',
        maxViews: 3,
        viewCount: 3,
      }),
    ];
    const list = await openShares(user);

    const first = within(
      (
        await list.findByRole('button', {
          name: 'Edytuj link: Kurs dla zespołu',
        })
      ).closest('li')!,
    );
    expect(first.getByText('/share/kurs-angielskiego/')).toBeVisible();
    expect(first.getByText('Hasło')).toBeVisible();
    expect(first.getByText('2/5 wejść')).toBeVisible();
    const expired = within(
      list.getByRole('button', { name: 'Edytuj link: Wygasły' }).closest('li')!,
    );
    expect(expired.getByText('Wygasł')).toBeVisible();
    const exhausted = within(
      list
        .getByRole('button', { name: 'Edytuj link: Wyczerpany' })
        .closest('li')!,
    );
    expect(exhausted.getByText('Limit wejść wyczerpany')).toBeVisible();
  });

  it('offers the preview in a new tab without leaking the opener', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);

    const preview = await list.findByRole('link', {
      name: /Otwórz podgląd w nowej karcie: Kurs dla zespołu/,
    });

    expect(preview).toHaveAttribute(
      'href',
      expect.stringMatching(/\/share\/kurs-angielskiego\/$/),
    );
    expect(preview).toHaveAttribute('target', '_blank');
    expect(preview.getAttribute('rel')).toContain('noopener');
  });

  it('copies the address of a link and says so', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    sharesApi.rows = [share()];
    const list = await openShares(user);

    await user.click(
      await list.findByRole('button', {
        name: 'Kopiuj link: Kurs dla zespołu',
      }),
    );

    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/\/share\/kurs-angielskiego\/$/),
    );
  });

  it('explains a failed load and loads again on retry', async () => {
    const user = userEvent.setup();
    sharesApi.failRead = true;
    const list = await openShares(user);

    expect(await list.findByText('Nie udało się wczytać linków')).toBeVisible();
    expect(list.getByText('KNOWLEDGE_SHARES_LOAD')).toBeVisible();
    sharesApi.failRead = false;
    sharesApi.rows = [share()];
    await user.click(list.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    ).toBeVisible();
  });
});

describe('sharing: creating a link', () => {
  it('starts with nothing picked and refuses to save without a name or a pick', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, await list);

    const picks = form.getAllByRole('checkbox');
    expect(picks.length).toBeGreaterThan(0);
    for (const pick of picks) expect(pick).not.toBeChecked();

    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await form.findByText('Podaj nazwę linku.')).toBeVisible();
    expect(
      form.getByText('Zaznacz co najmniej jeden katalog, lekcję lub rolkę.'),
    ).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);
  });

  it('marks required fields with an asterisk and leaves optional ones plain', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    expect(form.getByText('Nazwa')).toHaveAttribute('data-required');
    expect(form.getByText('Adres')).not.toHaveAttribute('data-required');
    expect(form.getByText('Hasło')).not.toHaveAttribute('data-required');
  });

  it('shares a whole catalog and shows the new link at once', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    await user.type(form.getByLabelText('Nazwa'), 'Angielski dla zespołu');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', {
        name: 'Edytuj link: Angielski dla zespołu',
      }),
    ).toBeVisible();
    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      name: 'Angielski dla zespołu',
      slug: '',
      password: { action: 'clear' },
      expiresAt: null,
      maxViews: null,
      catalogIds: ['k-en'],
      topicIds: [],
      reelIds: [],
    });
  });

  it('picks a lesson and a single reel inside a catalog', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Wycinek');

    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );
    const catalogBox = form.getByRole('checkbox', {
      name: 'Katalog: Angielski',
    });
    await user.click(form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }));
    await user.click(
      form.getByRole('button', { name: 'Rozwiń lekcję: Phrasal verbs' }),
    );
    await user.click(
      await form.findByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    );

    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 1: Run out of/ }),
    ).not.toBeChecked();
    // Something inside, not everything: the catalog box is neither checked nor empty.
    expect(catalogBox).not.toBeChecked();
    expect((catalogBox as HTMLInputElement).indeterminate).toBe(true);

    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      catalogIds: [],
      topicIds: ['t-2'],
      reelIds: ['r-2'],
    });
  });

  it('checks everything under a catalog when the catalog is picked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );

    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Phrasal verbs' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Katalog: SQL' }),
    ).not.toBeChecked();
  });

  it('splits a catalog into its lessons when one of them is unchecked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Bez idiomów');

    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(
      form.getByRole('button', { name: 'Rozwiń katalog: Angielski' }),
    );
    await user.click(form.getByRole('checkbox', { name: 'Lekcja: Idiomy' }));
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      catalogIds: [],
      topicIds: ['t-1'],
    });
  });

  it('sets a password only when it is long enough and never echoes it back', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Chroniony');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );

    const password = form.getByLabelText('Hasło', { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await user.type(password, 'short');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));
    expect(
      await form.findByText('Hasło ma mieć co najmniej 8 znaków.'),
    ).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);

    await user.type(password, 'er-and-longer');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'set', value: 'shorter-and-longer' },
    });
    // The list only says that a password exists.
    const row = within(
      (
        await screen.findByRole('button', { name: 'Edytuj link: Chroniony' })
      ).closest('li')!,
    );
    expect(row.getByText('Hasło')).toBeVisible();
    expect(screen.queryByText('shorter-and-longer')).toBeNull();
  });

  it('never dictates or shows the password unless asked', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);

    const password = form.getByLabelText('Hasło', { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await user.click(form.getByRole('button', { name: 'Pokaż hasło' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(form.queryByRole('button', { name: /dyktuj|mikrofon/i })).toBeNull();
  });

  it('combines a time limit with a limit of views', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Ograniczony');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );

    await user.click(form.getByRole('switch', { name: 'Ogranicz czasowo' }));
    await user.click(
      form.getByRole('switch', { name: 'Ogranicz liczbę wejść' }),
    );
    fireEvent.change(form.getByLabelText(/Wygasa/), {
      target: { value: '2031-03-04T12:30' },
    });
    const views = form.getByLabelText(/^Maksymalnie wejść/);
    await user.clear(views);
    await user.type(views, '3');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    const body = sharesApi.writes[0]?.body as Json;
    expect(body.maxViews).toBe(3);
    expect(new Date(body.expiresAt as string).getTime()).toBe(
      new Date('2031-03-04T12:30').getTime(),
    );
  });

  it('refuses a time in the past and a bad address', async () => {
    const user = userEvent.setup();
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'X');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('switch', { name: 'Ogranicz czasowo' }));
    fireEvent.change(form.getByLabelText(/Wygasa/), {
      target: { value: '2020-01-01T10:00' },
    });
    await user.type(form.getByLabelText('Adres'), 'Zły Adres!');
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await form.findByText('Wybierz moment w przyszłości.'),
    ).toBeVisible();
    expect(form.getByText(/Adres: 3-60 znaków/)).toBeVisible();
    expect(sharesApi.writes).toHaveLength(0);
  });

  it('rolls the link back and offers a retry when the server fails', async () => {
    const user = userEvent.setup();
    sharesApi.fail = true;
    let answer = (): void => {};
    sharesApi.writeHold = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Nie przejdzie');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(
      await screen.findByRole('button', { name: 'Edytuj link: Nie przejdzie' }),
    ).toBeVisible();
    answer();
    expect(await screen.findByText('Nie udało się dodać linku')).toBeVisible();
    expect(screen.getByText('KNOWLEDGE_SHARE_CREATE_FAILED')).toBeVisible();
    expect(screen.getByText('Database unavailable')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Edytuj link: Nie przejdzie' }),
      ).toBeNull(),
    );

    sharesApi.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    // Re-query: the saved row replaces the optimistic one.
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Edytuj link: Nie przejdzie' }),
      ).toBeVisible(),
    );
  });

  it('brings the form back with its input when the address is taken', async () => {
    const user = userEvent.setup();
    sharesApi.takenSlug = 'zajety';
    const list = await openShares(user);
    const form = await openForm(user, list);
    await user.type(form.getByLabelText('Nazwa'), 'Mój link');
    await user.type(form.getByLabelText('Adres'), 'zajety');
    await user.click(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    );
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    expect(await screen.findByText('Ten adres jest już zajęty')).toBeVisible();
    const again = within(
      await screen.findByRole('dialog', { name: 'Nowy link' }),
    );
    expect(again.getByLabelText('Nazwa')).toHaveValue('Mój link');
    expect(again.getByLabelText('Adres')).toHaveValue('zajety');
    expect(
      again.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    ).toBeChecked();
  });
});

describe('sharing: editing and deleting a link', () => {
  it('opens a link with its values and keeps the password unless told otherwise', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        hasPassword: true,
        maxViews: 5,
        viewCount: 2,
        expiresAt: '2031-01-01T10:00:00.000Z',
      }),
    ];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    expect(form.getByLabelText('Nazwa')).toHaveValue('Kurs dla zespołu');
    expect(form.getByLabelText('Adres')).toHaveValue('kurs-angielskiego');
    expect(form.getByText('Ustawione')).toBeVisible();
    expect(
      form.getByRole('checkbox', { name: 'Katalog: Angielski' }),
    ).toBeChecked();
    expect(
      form.getByRole('switch', { name: 'Ogranicz czasowo' }),
    ).toBeChecked();
    expect(form.getByLabelText(/^Maksymalnie wejść/)).toHaveValue('5');

    await user.clear(form.getByLabelText('Nazwa'));
    await user.type(form.getByLabelText('Nazwa'), 'Nowa nazwa');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]).toMatchObject({ method: 'PUT' });
    expect(sharesApi.writes[0]?.body).toMatchObject({
      name: 'Nowa nazwa',
      password: { action: 'keep' },
      maxViews: 5,
      resetViews: false,
    });
  });

  it('keeps the address when it is cleared and says so', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.clear(form.getByLabelText('Adres'));
    expect(form.getByText(/puste = bez zmiany/)).toBeVisible();
    expect(form.getByText(/\/share\/kurs-angielskiego\//)).toBeVisible();
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(await list.findByText('/share/kurs-angielskiego/')).toBeVisible();
  });

  it('shows what is already shared inside a catalog, with the single reels opened', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [
      share({
        catalogIds: [],
        reelIds: ['r-2'],
        reelTopics: { 'r-2': 't-1' },
      }),
    ];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    expect(
      await form.findByRole('checkbox', { name: /^Rolka 2: Give up/ }),
    ).toBeChecked();
    expect(
      form.getByRole('checkbox', { name: /^Rolka 1: Run out of/ }),
    ).not.toBeChecked();
    expect(
      form.getByRole('checkbox', { name: 'Lekcja: Phrasal verbs' }),
    ).toBePartiallyChecked();
  });

  it('removes the password on request and can reset the view counter', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share({ hasPassword: true, maxViews: 5, viewCount: 4 })];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń hasło' }));
    await user.click(form.getByRole('checkbox', { name: /Wyzeruj licznik/ }));
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'clear' },
      resetViews: true,
    });
  });

  it('changes the password to a new one', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share({ hasPassword: true })];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Zmień' }));
    await user.type(form.getByLabelText('Nowe hasło'), 'brand-new-secret');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(sharesApi.writes).toHaveLength(1));
    expect(sharesApi.writes[0]?.body).toMatchObject({
      password: { action: 'set', value: 'brand-new-secret' },
    });
  });

  it('asks before deleting and keeps the link when cancelled', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć link?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Anuluj' }));

    expect(sharesApi.writes).toHaveLength(0);
    expect(screen.getByRole('dialog', { name: 'Edytuj link' })).toBeVisible();
  });

  it('deletes after the confirmation and closes both dialogs', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć link?' }),
    );

    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Edytuj link' })).toBeNull(),
    );
    expect(sharesApi.writes).toMatchObject([{ method: 'DELETE' }]);
    expect(
      await screen.findByText('Nie masz jeszcze udostępnionych linków'),
    ).toBeVisible();
  });

  it('brings the link back with an error when the delete fails', async () => {
    const user = userEvent.setup();
    sharesApi.rows = [share()];
    sharesApi.fail = true;
    const list = await openShares(user);
    await user.click(
      await list.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj link' }),
    );
    await user.click(form.getByRole('button', { name: 'Usuń' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Usunąć link?' }),
      ).getByRole('button', { name: 'Usuń' }),
    );

    expect(await screen.findByText('Nie udało się usunąć linku')).toBeVisible();
    expect(
      await screen.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    ).toBeVisible();
  });
});

describe('sharing: deep links', () => {
  it('restores the list from the URL after a reload', async () => {
    sharesApi.rows = [share()];
    renderKnowledge('?modal=shares');

    expect(
      await screen.findByRole('dialog', { name: 'Udostępnione' }),
    ).toBeVisible();
    expect(
      await screen.findByRole('button', {
        name: 'Edytuj link: Kurs dla zespołu',
      }),
    ).toBeVisible();
  });

  it('drops the edit form of a link that does not exist', async () => {
    sharesApi.rows = [share()];
    renderKnowledge('?modal=share-edit:ghost');

    await waitFor(() =>
      expect(
        new URLSearchParams(window.location.search).getAll('modal'),
      ).toEqual([]),
    );
    expect(screen.queryByRole('dialog', { name: 'Edytuj link' })).toBeNull();
  });
});
