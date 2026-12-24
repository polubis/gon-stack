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

/** The server side of the ratings: one per reel, as the database keeps them. */
let ratings: Record<string, string> = {};
let readFails = false;
let saveAnswer: number | null = null;

const server = setupServer(
  http.post('/api/share/open/', () =>
    HttpResponse.json({ code: 200, data: tree }),
  ),
  http.post('/api/share/progress/', () =>
    HttpResponse.json({ code: 200, data: { done: [], savedTo: 'device' } }),
  ),
  http.post('/api/share/rating/', () =>
    readFails
      ? HttpResponse.error()
      : HttpResponse.json({ code: 200, data: { ratings } }),
  ),
  http.put('/api/share/rating/', async ({ request }) => {
    if (saveAnswer !== null)
      return HttpResponse.json({
        code: saveAnswer,
        type: 'conflict',
        message: 'x',
      });
    const body = (await request.json()) as {
      reelId: string;
      category: string;
    };
    ratings = { ...ratings, [body.reelId]: body.category };
    return HttpResponse.json({ code: 200, data: {} });
  }),
);

/** Counts the notes played; the browser has no audio here. */
let notes = 0;
const audioNode = () => {
  const param = {
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
  };
  const node = {
    gain: param,
    frequency: param,
    Q: param,
    type: '',
    buffer: null,
    connect: () => node,
    start: () => undefined,
    stop: () => undefined,
  };
  return node;
};
class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 100;
  destination = {};
  createGain = audioNode;
  createBiquadFilter = audioNode;
  createConvolver = audioNode;
  createOscillator = () => {
    notes += 1;
    return audioNode();
  };
  createBuffer = (_: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
}

beforeAll(() => {
  vi.stubGlobal('AudioContext', FakeAudioContext);
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});
beforeEach(() => {
  ratings = {};
  readFails = false;
  saveAnswer = null;
  notes = 0;
  window.localStorage.clear();
  window.history.replaceState(null, '', '/share/kurs-sql/');
});

type User = ReturnType<typeof userEvent.setup>;

// jsdom loads no CSS: layers over the open player are not seen there.
const setup = () => userEvent.setup({ pointerEventsCheck: 0 });

const openLesson = async (user: User) => {
  await user.click(
    await screen.findByRole('button', { name: 'Otwórz lekcję: Joiny' }),
  );
  return screen.findByRole('dialog', { name: 'Joiny' });
};

const panel = () => screen.findByRole('dialog', { name: 'Ocena rolki' });

const rate = async (user: User, button: HTMLElement, label: string) => {
  await user.click(button);
  const picker = await panel();
  await user.click(
    within(picker).getByRole('button', { name: `Ocena: ${label}` }),
  );
  await user.click(
    within(picker).getByRole('button', { name: 'Wyślij ocenę' }),
  );
};

describe('rating a shared reel', () => {
  // First on purpose: a send plays on timers that outlive its own test.
  it('plays a note for each pick and a run up the scale on send', async () => {
    const user = setup();
    render(<Main />);
    const player = await openLesson(user);
    await user.click(
      await within(player).findByRole('button', { name: 'Oceń rolkę' }),
    );
    const picker = await panel();
    await user.click(
      within(picker).getByRole('button', { name: 'Ocena: Kiepska' }),
    );
    // Two partials of one note.
    expect(notes).toBe(2);

    await user.click(
      within(picker).getByRole('button', { name: 'Wyślij ocenę' }),
    );
    // Then all five: 3 + 3 + 3 + 2 + 2 partials.
    await waitFor(() => expect(notes).toBe(15));
  });

  it('sends one of five reactions and shows it on the button', async () => {
    const user = setup();
    render(<Main />);
    const player = await openLesson(user);
    await user.click(
      await within(player).findByRole('button', { name: 'Oceń rolkę' }),
    );

    const picker = await panel();
    expect(
      within(picker).getAllByRole('button', { name: /^Ocena:/ }),
    ).toHaveLength(5);
    const send = within(picker).getByRole('button', { name: 'Wyślij ocenę' });
    expect(send).toBeDisabled();
    await user.click(
      within(picker).getByRole('button', { name: 'Ocena: Dobra' }),
    );
    await user.click(send);

    expect(
      await within(player).findByRole('button', {
        name: 'Twoja ocena: Dobra. Zmień ocenę rolki',
      }),
    ).toBeVisible();
    await waitFor(() => expect(ratings).toEqual({ [FIRST]: 'good' }));
    expect(
      screen.queryByRole('dialog', { name: 'Ocena rolki' }),
    ).not.toBeInTheDocument();
  });

  it('keeps one rating per reel that can be changed, also after a reload', async () => {
    ratings = { [FIRST]: 'good' };
    const user = setup();
    render(<Main />);
    const player = await openLesson(user);
    const button = await within(player).findByRole('button', {
      name: /Twoja ocena: Dobra/,
    });

    await user.click(button);
    expect(
      within(await panel()).getByRole('button', { name: 'Ocena: Dobra' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Ocena rolki' }),
      ).not.toBeInTheDocument(),
    );
    await rate(user, button, 'Świetna');

    await waitFor(() => expect(ratings).toEqual({ [FIRST]: 'perfect' }));
    await user.click(
      within(player).getByRole('button', { name: 'Następna rolka' }),
    );
    expect(
      within(player).getByRole('button', { name: 'Oceń rolkę' }),
    ).toBeVisible();
  });

  it('stays silent when the app sounds are switched off', async () => {
    window.localStorage.setItem(
      'parka:sounds',
      JSON.stringify({ enabled: false }),
    );
    const user = setup();
    render(<Main />);
    const player = await openLesson(user);

    await rate(
      user,
      await within(player).findByRole('button', { name: 'Oceń rolkę' }),
      'Niezła',
    );

    await waitFor(() => expect(ratings).toEqual({ [FIRST]: 'decent' }));
    expect(notes).toBe(0);
  });

  it('takes a refused rating back, explains why and saves on retry', async () => {
    saveAnswer = 409;
    const user = setup();
    render(<Main />);
    const player = await openLesson(user);

    await rate(
      user,
      await within(player).findByRole('button', { name: 'Oceń rolkę' }),
      'Słaba',
    );

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent('SHARE_RATING_SAVE');
    expect(toast).toHaveTextContent('już oceniona na koncie');
    expect(
      within(player).getByRole('button', { name: 'Oceń rolkę' }),
    ).toBeVisible();

    saveAnswer = null;
    await user.click(
      within(toast).getByRole('button', { name: 'Spróbuj ponownie' }),
    );
    await waitFor(() => expect(ratings).toEqual({ [FIRST]: 'bad' }));
    expect(
      within(player).getByRole('button', { name: /Twoja ocena: Słaba/ }),
    ).toBeVisible();
  });

  it('says when the ratings cannot be read and reads them again on retry', async () => {
    readFails = true;
    ratings = { [FIRST]: 'good' };
    const user = setup();
    render(<Main />);

    const toast = await screen.findByRole('alert');
    expect(toast).toHaveTextContent('SHARE_RATING_LOAD');
    readFails = false;
    await user.click(
      within(toast).getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    const player = await openLesson(user);
    expect(
      await within(player).findByRole('button', { name: /Twoja ocena: Dobra/ }),
    ).toBeVisible();
  });
});
