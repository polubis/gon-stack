import { render, screen, waitFor } from '@testing-library/react';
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

type Json = Record<string, unknown>;

const REEL = '00000000-0000-4000-8000-0000000000e1';
const EXAM = [
  '```exam',
  'attempts: 2',
  'duration: 5',
  'question-time: 30',
  '---',
  'type: single',
  'question: 2+2?',
  '- [x] 4',
  '- [ ] 5',
  '```',
].join('\n');

const tree = (name = 'Egzamin w linku') => ({
  name,
  expiresAt: null,
  remainingViews: null,
  catalogs: [
    {
      id: 'c-1',
      name: 'Kurs',
      description: '',
      topics: [
        {
          id: 't-1',
          title: 'Lekcja',
          description: '',
          reels: [{ id: REEL, body: EXAM }],
        },
      ],
    },
  ],
});

let protectedLink = false;
const attemptCalls: Json[] = [];
const saveCalls: Json[] = [];

const server = setupServer(
  http.post('/api/share/rating/', () =>
    HttpResponse.json({ code: 200, data: { ratings: {} } }),
  ),
  http.post('/api/share/progress/', () =>
    HttpResponse.json({ code: 200, data: { done: [], savedTo: 'device' } }),
  ),
  http.post('/api/share/open/', async ({ request }) => {
    const body = (await request.json()) as Json;
    if (protectedLink && !body.password)
      return HttpResponse.json({
        code: 401,
        type: 'password-required',
        message: 'Password required',
      });
    return HttpResponse.json({ code: 200, data: tree() });
  }),
  http.post('/api/knowledge/exams/attempts/', async ({ request }) => {
    attemptCalls.push((await request.json()) as Json);
    return HttpResponse.json({
      code: 200,
      data: { attemptsUsed: 0, maxAttempts: 2, best: null },
    });
  }),
  http.post('/api/knowledge/exams/results/', async ({ request }) => {
    saveCalls.push((await request.json()) as Json);
    return HttpResponse.json({
      code: 201,
      data: { attempt: 1, attemptsUsed: 1, maxAttempts: 2, savedTo: 'device' },
    });
  }),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
beforeEach(() => {
  protectedLink = false;
  attemptCalls.length = 0;
  saveCalls.length = 0;
  window.localStorage.clear();
  window.history.replaceState(null, '', '/share/kurs-sql/');
});

const takeExam = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole('button', { name: /^Otwórz lekcję: Lekcja / }),
  );
  await user.click(await screen.findByText('1. 2+2?'));
  await user.click(
    await screen.findByRole('button', { name: 'Zaczynam egzamin' }),
  );
  await user.click(screen.getByRole('radio', { name: '4' }));
  await user.click(screen.getByRole('button', { name: 'Zakończ egzamin' }));
};

describe('exam in a shared link', () => {
  it('saves the result of an anonymous visitor with the link address and a device id', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await takeExam(user);

    expect(
      await screen.findByText(
        'Wynik zapisany anonimowo, pod identyfikatorem tej przeglądarki.',
      ),
    ).toBeVisible();
    expect(saveCalls).toHaveLength(1);
    expect(saveCalls[0]).toMatchObject({
      reelId: REEL,
      exam: 0,
      slug: 'kurs-sql',
      score: 1,
      total: 1,
    });
    expect(String(saveCalls[0]!.session)).toMatch(/^[0-9a-f]{48}$/);
    expect(saveCalls[0]).not.toHaveProperty('password');
  });

  it('scores the picked answer of an anonymous visitor when the options are shuffled', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const user = userEvent.setup();
    render(<Main />);

    await takeExam(user);

    await waitFor(() => expect(saveCalls).toHaveLength(1));
    expect(saveCalls[0]).toMatchObject({ score: 1, total: 1 });
  });

  it('reuses the device id kept in the browser', async () => {
    window.localStorage.setItem('parka:exam-session', 'ef'.repeat(24));
    const user = userEvent.setup();
    render(<Main />);

    await takeExam(user);

    await waitFor(() => expect(saveCalls).toHaveLength(1));
    expect(saveCalls[0]!.session).toBe('ef'.repeat(24));
  });

  it('sends the link password along when the link is protected', async () => {
    protectedLink = true;
    const user = userEvent.setup();
    render(<Main />);
    await user.type(await screen.findByLabelText('Hasło'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Otwórz' }));

    await takeExam(user);

    await waitFor(() => expect(saveCalls).toHaveLength(1));
    expect(saveCalls[0]).toMatchObject({ password: 'correct horse' });
    expect(attemptCalls[0]).toMatchObject({ password: 'correct horse' });
  });
});
