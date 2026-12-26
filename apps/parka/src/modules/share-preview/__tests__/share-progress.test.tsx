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
} from 'vitest';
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

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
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
    await screen.findByRole('button', { name: 'Otwórz lekcję: Joiny' }),
  );
  return screen.findByRole('dialog', { name: 'Joiny' });
};

const summary = () => screen.findByRole('region', { name: 'Twój postęp' });

describe('finished reels in a shared link', () => {
  it('marks a reel finished and keeps it after the page is opened again', async () => {
    const user = userEvent.setup();
    const first = render(<Main />);
    expect(await summary()).toHaveTextContent('Przeczytane rolki: 0 z 2');

    const player = await openLesson(user);
    const mark = await within(player).findByRole('button', {
      name: 'Rolka przeczytana',
    });
    await user.click(mark);
    expect(mark).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(player).getByRole('button', { name: 'Zamknij' }));
    expect(await summary()).toHaveTextContent('Przeczytane rolki: 1 z 2');
    expect(screen.getByText('1 z 2 rolek')).toBeVisible();

    first.unmount();
    render(<Main />);
    await waitFor(async () =>
      expect(await summary()).toHaveTextContent('Przeczytane rolki: 1 z 2'),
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

    expect(within(player).getByText('Joiny: 2 z 2 rolek.')).toBeVisible();
    await waitFor(() => expect([...done]).toEqual([FIRST, SECOND]));
  });

  it('tells a signed-in visitor the progress goes to the account', async () => {
    savedTo = 'account';
    render(<Main />);

    expect(
      await screen.findByText('Postęp zapisuje się na Twoim koncie.'),
    ).toBeVisible();
  });

  it('tells an anonymous visitor the progress stays with this browser', async () => {
    render(<Main />);

    expect(
      await screen.findByText(
        'Postęp zapisuje się anonimowo, dla tej przeglądarki.',
      ),
    ).toBeVisible();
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
    expect(await summary()).toHaveTextContent('Przeczytane rolki: 0 z 2');
  });
});
