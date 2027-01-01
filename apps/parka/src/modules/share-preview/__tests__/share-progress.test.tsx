import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { segments } from '@/modules/knowledge/__tests__/segments';
import { Main } from '../presentation/main';

const FIRST = '00000000-0000-4000-8000-0000000000f1';
const SECOND = '00000000-0000-4000-8000-0000000000f2';

const tree = {
  name: 'Kurs',
  expiresAt: null,
  remainingViews: null,
  catalogs: [
    {
      id: 'c-1',
      name: 'Bazy',
      description: '',
      topics: [
        {
          id: 't-1',
          title: 'Joiny',
          description: '',
          reels: [
            { id: FIRST, body: 'Pierwsza' },
            { id: SECOND, body: 'Druga' },
          ],
        },
      ],
    },
  ],
};

/** The server side of the marks, as the database keeps them per reader. */
let done = new Set<string>();
let savedTo: 'account' | 'device' = 'device';
let readFails = false;
let saveAnswer: number | null = null;

const server = setupServer(
  http.post('/api/share/open/', () =>
    HttpResponse.json({ code: 200, data: tree }),
  ),
  http.post('/api/share/rating/', () =>
    HttpResponse.json({ code: 200, data: { ratings: {} } }),
  ),
  http.post('/api/share/progress/', () =>
    readFails
      ? HttpResponse.error()
      : HttpResponse.json({
          code: 200,
          data: { done: [...done], savedTo },
        }),
  ),
  http.put('/api/share/progress/', async ({ request }) => {
    if (saveAnswer !== null)
      return HttpResponse.json({
        code: saveAnswer,
        type: 'gone',
        message: 'x',
      });
    const mark = (await request.json()) as { reelId: string; done: boolean };
    if (mark.done) done.add(mark.reelId);
    else done.delete(mark.reelId);
    return HttpResponse.json({ code: 200, data: { savedTo } });
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());
beforeEach(() => {
  done = new Set();
  savedTo = 'device';
  readFails = false;
  saveAnswer = null;
  window.localStorage.clear();
  window.history.replaceState(null, '', '/share/kurs-sql/');
});

const openLesson = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole('button', { name: /^Otwórz lekcję: Joiny / }),
  );
  return screen.findByRole('dialog', { name: 'Joiny' });
};

const summary = () => screen.findByRole('region', { name: 'Twój postęp' });

describe('finished reels in a shared link', () => {
  it('marks a reel finished and keeps it after the page is opened again', async () => {
    const user = userEvent.setup();
    const first = render(<Main />);
    expect(await summary()).toHaveTextContent('Ukończone rolki0 z 2');

    const player = await openLesson(user);
    const mark = await within(player).findByRole('button', {
      name: 'Rolka przeczytana',
    });
    await user.click(mark);
    expect(mark).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(player).getByRole('button', { name: 'Zamknij' }));
    expect(await summary()).toHaveTextContent('Ukończone rolki1 z 2');
    expect(screen.getByText('1/2 rolek')).toBeVisible();

    first.unmount();
    render(<Main />);
    await waitFor(async () =>
      expect(await summary()).toHaveTextContent('Ukończone rolki1 z 2'),
    );
  });

  it('resumes a lesson at the first unfinished reel and can unmark one', async () => {
    done = new Set([FIRST]);
    const user = userEvent.setup();
    render(<Main />);
    await summary();

    const player = await openLesson(user);
    expect(await within(player).findByText('Druga')).toBeVisible();
    await user.click(
      within(player).getByRole('button', { name: 'Poprzednia rolka' }),
    );
    const mark = within(player).getByRole('button', {
      name: 'Rolka przeczytana',
    });
    expect(mark).toHaveAttribute('aria-pressed', 'true');
    await user.click(mark);

    expect(mark).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => expect(done.size).toBe(0));
  });

  it('shows read, unread and current reels apart from each other', async () => {
    done = new Set([FIRST]);
    const user = userEvent.setup();
    render(<Main />);
    await summary();
    const player = await openLesson(user);
    await within(player).findByText('Druga');
    const jump = within(player).getByRole('button', {
      name: 'Przejdź do rolki (Rolka 2 z 2 · przeczytane 1)',
    });
    expect(segments(player)).toEqual(['read', 'current unread, outlined']);

    await user.click(
      within(player).getByRole('button', { name: 'Rolka przeczytana' }),
    );
    expect(segments(player)).toEqual(['read', 'current read']);
    expect(jump).toHaveTextContent('Rolka 2 z 2 · przeczytane 2');

    await user.click(jump);
    const picker = within(
      await screen.findByRole('dialog', { name: 'Przejdź do rolki' }),
    );
    expect(picker.getAllByRole('button', { name: /przeczytana/ })).toHaveLength(
      2,
    );
  });

  it('marks the whole lesson finished from its last reel', async () => {
    const user = userEvent.setup();
    render(<Main />);
    await summary();
    const player = await openLesson(user);
    await user.click(
      await within(player).findByRole('button', { name: 'Następna rolka' }),
    );

    await user.click(
      within(player).getByRole('button', {
        name: 'Oznacz wszystkie jako przeczytane',
      }),
    );

    expect(
      within(player).getByRole('heading', { name: 'Lekcja ukończona' }),
    ).toBeVisible();
    await waitFor(() => expect([...done]).toEqual([FIRST, SECOND]));
  });

  it('marks a whole lesson finished from the list and keeps it after a reload', async () => {
    const user = userEvent.setup();
    const first = render(<Main />);
    await summary();

    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Joiny' }),
    );
    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
    await user.click(
      screen.getByRole('menuitem', {
        name: 'Oznacz jako przeczytane wszystkie rolki lekcji: Joiny',
      }),
    );

    expect(screen.getByText('2/2 rolek')).toBeVisible();
    expect(await summary()).toHaveTextContent('Ukończone rolki2 z 2');
    expect(screen.queryByRole('button', { name: 'Więcej: Joiny' })).toBeNull();
    await waitFor(() => expect([...done]).toEqual([FIRST, SECOND]));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /^Otwórz lekcję: Joiny / }),
      ).toHaveFocus(),
    );

    first.unmount();
    window.history.replaceState(null, '', '/share/kurs-sql/');
    render(<Main />);
    await waitFor(async () =>
      expect(await summary()).toHaveTextContent('Ukończone rolki2 z 2'),
    );
    expect(screen.queryByRole('button', { name: 'Więcej: Joiny' })).toBeNull();
  });

  it('marks a lesson finished from the dialog of all lessons with the keyboard', async () => {
    done = new Set([FIRST]);
    window.history.replaceState(null, '', '/share/kurs-sql/?modal=topics');
    const user = userEvent.setup();
    render(<Main />);
    const dialog = await screen.findByRole('dialog', { name: 'Lekcje' });

    (
      await within(dialog).findByRole('button', { name: 'Więcej: Joiny' })
    ).focus();
    await user.keyboard('{Enter}');
    await screen.findByRole('menuitem');
    await user.keyboard('{Enter}');

    expect(await within(dialog).findByText('2/2 rolek')).toBeVisible();
    await waitFor(() => expect([...done]).toEqual([FIRST, SECOND]));
  });

  it.each([
    { motion: 'animated', reduce: false },
    { motion: 'reduced', reduce: true },
  ])(
    'takes a marked lesson out of a filtered list, $motion motion',
    async ({ reduce }) => {
      vi.stubGlobal('matchMedia', (media: string) => ({
        matches: media.includes('reduced-motion') && reduce,
        media,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const [catalog] = tree.catalogs;
      const other = {
        id: 't-2',
        title: 'Indeksy',
        description: '',
        reels: [
          { id: '00000000-0000-4000-8000-0000000000f3', body: 'Trzecia' },
        ],
      };
      server.use(
        http.post('/api/share/open/', () =>
          HttpResponse.json({
            code: 200,
            data: {
              ...tree,
              catalogs: [{ ...catalog!, topics: [...catalog!.topics, other] }],
            },
          }),
        ),
      );
      window.history.replaceState(
        null,
        '',
        '/share/kurs-sql/?progress=untouched',
      );
      const user = userEvent.setup();
      render(<Main />);
      await summary();

      await user.click(
        await screen.findByRole('button', { name: 'Więcej: Joiny' }),
      );
      await user.click(screen.getByRole('menuitem'));

      // Leaving: still on screen for a moment, but no longer operable.
      expect(screen.queryByText('Joiny') === null).toBe(reduce);
      expect(
        screen.queryByRole('button', { name: /^Otwórz lekcję: Joiny / }),
      ).toBeNull();
      await waitFor(() => expect(screen.queryByText('Joiny')).toBeNull());
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: /^Otwórz lekcję: Indeksy / }),
        ).toHaveFocus(),
      );
    },
  );

  it('offers no lesson menu while the marks are still being read', async () => {
    let answer = () => {};
    server.use(
      http.post('/api/share/progress/', async () => {
        await new Promise<void>((resolve) => (answer = resolve));
        return HttpResponse.json({
          code: 200,
          data: { done: [], savedTo: 'device' },
        });
      }),
    );
    render(<Main />);
    expect(
      await screen.findByRole('status', { name: 'Ładowanie postępu' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Więcej: Joiny' })).toBeNull();

    answer();
    expect(
      await screen.findByRole('button', { name: 'Więcej: Joiny' }),
    ).toBeVisible();
  });

  it('tells a signed-in visitor the progress goes to the account', async () => {
    savedTo = 'account';
    render(<Main />);

    expect(await summary()).toHaveTextContent(
      'Postęp na Twoim koncie. Zobaczysz go po zalogowaniu na innym urządzeniu.',
    );
    expect(screen.queryByText(/tylko dla tej przeglądarki/)).toBeNull();
  });

  it('tells an anonymous visitor the progress stays with this browser', async () => {
    render(<Main />);

    expect(await summary()).toHaveTextContent(
      'Postęp tylko dla tej przeglądarki. Na innym urządzeniu go nie zobaczysz.',
    );
    expect(screen.queryByText(/na Twoim koncie/)).toBeNull();
  });

  it('takes the mark back, explains why and saves on retry', async () => {
    saveAnswer = 410;
    // jsdom loads no CSS: the toast's `pointer-events-auto` over the open
    // player is not seen there.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Main />);
    await summary();
    const player = await openLesson(user);
    const mark = await within(player).findByRole('button', {
      name: 'Rolka przeczytana',
    });

    await user.click(mark);

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent('SHARE_PROGRESS_SAVE');
    expect(toast).toHaveTextContent('Czas dostępu do tych materiałów minął.');
    expect(mark).toHaveAttribute('aria-pressed', 'false');

    saveAnswer = null;
    await user.click(
      within(toast).getByRole('button', { name: 'Spróbuj ponownie' }),
    );
    await waitFor(() => expect([...done]).toEqual([FIRST]));
    expect(mark).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps the materials readable when progress cannot be read, with a retry', async () => {
    readFails = true;
    const user = userEvent.setup();
    render(<Main />);

    const error = await screen.findByRole('alert');
    expect(error).toHaveTextContent('SHARE_PROGRESS_LOAD');
    expect(screen.getByText('Joiny')).toBeVisible();

    readFails = false;
    await user.click(
      within(error).getByRole('button', { name: 'Spróbuj ponownie' }),
    );
    expect(await summary()).toHaveTextContent('Ukończone rolki0 z 2');
  });
});
