import { act, render, screen, waitFor } from '@testing-library/react';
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
import { Markdown } from '../presentation/markdown';

type Json = Record<string, unknown>;

const SOURCE = [
  '```exam',
  'attempts: 2',
  'duration: 1',
  'question-time: 10',
  '---',
  'type: single',
  'question: 2+2?',
  '- [x] 4',
  '- [ ] 5',
  '---',
  'type: text',
  'question: Capital of Poland?',
  'answer: Warsaw',
  '```',
].join('\n');

const host = { reelId: '00000000-0000-4000-8000-000000000001' };

let attemptsUsed = 0;
let saveAnswer: () => Json = () => ({});
const attemptCalls: Json[] = [];
const saveCalls: Json[] = [];

const server = setupServer(
  http.post('/api/knowledge/exams/attempts/', async ({ request }) => {
    attemptCalls.push((await request.json()) as Json);
    return HttpResponse.json({
      code: 200,
      data: { attemptsUsed, maxAttempts: 2, best: null },
    });
  }),
  http.post('/api/knowledge/exams/results/', async ({ request }) => {
    saveCalls.push((await request.json()) as Json);
    return HttpResponse.json(saveAnswer());
  }),
);

const saved = (savedTo: 'account' | 'device') => () => {
  attemptsUsed += 1;
  return {
    code: 201,
    data: { attempt: attemptsUsed, attemptsUsed, maxAttempts: 2, savedTo },
  };
};

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
beforeEach(() => {
  attemptsUsed = 0;
  attemptCalls.length = 0;
  saveCalls.length = 0;
  saveAnswer = saved('account');
  window.localStorage.clear();
});

const startExam = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByText('1. 2+2?'));
  await user.click(
    await screen.findByRole('button', { name: 'Zaczynam egzamin' }),
  );
};

const solve = async (
  user: ReturnType<typeof userEvent.setup>,
  answers: { first: string; second: string },
) => {
  await user.click(screen.getByRole('radio', { name: answers.first }));
  await user.click(screen.getByRole('button', { name: 'Zatwierdź i dalej' }));
  await user.type(
    screen.getByRole('textbox', { name: 'Odpowiedź 2' }),
    answers.second,
  );
  await user.click(screen.getByRole('button', { name: 'Zakończ egzamin' }));
};

describe('exam block', () => {
  it('explains the rules on the first touch and starts only after the reader agrees', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);

    await user.click(await screen.findByText('1. 2+2?'));

    const notice = await screen.findByRole('alertdialog', {
      name: 'To jest egzamin',
    });
    expect(notice).toHaveTextContent('2 powtórzenia');
    expect(notice).toHaveTextContent('Czas całego egzaminu: 1 min');
    expect(notice).toHaveTextContent('Czas na pytanie: 10 s');
    expect(notice).toHaveTextContent('Wynik zostanie zapisany');
    expect(screen.queryByRole('timer')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Zaczynam egzamin' }));

    expect(screen.getAllByRole('timer')).toHaveLength(2);
    expect(screen.getByText('Pytanie 1 z 2')).toBeVisible();
  });

  it('shows the notice when the reader tabs into the exam', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    await screen.findByText('1. 2+2?');

    await user.tab();

    expect(
      await screen.findByRole('alertdialog', { name: 'To jest egzamin' }),
    ).toBeVisible();
  });

  it('goes back to the question when the reader steps back from the notice', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    await user.click(await screen.findByText('1. 2+2?'));

    await user.click(await screen.findByRole('button', { name: 'Wróć' }));

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('1. 2+2?')).toBeVisible();
  });

  it('grades the answers and saves the result to the account', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    await startExam(user);

    await solve(user, { first: '4', second: 'warsaw' });

    expect(await screen.findByText('Wynik: 2/2')).toBeVisible();
    expect(
      await screen.findByText('Wynik zapisany na Twoim koncie.'),
    ).toBeVisible();
    expect(saveCalls).toHaveLength(1);
    expect(saveCalls[0]).toMatchObject({
      reelId: host.reelId,
      exam: 0,
      score: 2,
      total: 2,
      timedOut: false,
    });
    expect(String(saveCalls[0]!.session)).toMatch(/^[0-9a-f]{48}$/);
  });

  it('saves an anonymous result under the device id and keeps the same id next time', async () => {
    saveAnswer = saved('device');
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={{ ...host, slug: 'kurs-sql' }} />);
    await startExam(user);

    await solve(user, { first: '5', second: 'Warsaw' });
    expect(
      await screen.findByText(
        'Wynik zapisany anonimowo, pod identyfikatorem tej przeglądarki.',
      ),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Spróbuj ponownie/ }));
    await solve(user, { first: '4', second: 'Warsaw' });
    await waitFor(() => expect(saveCalls).toHaveLength(2));

    expect(saveCalls[0]).toMatchObject({ slug: 'kurs-sql', score: 1 });
    expect(saveCalls[1]!.session).toBe(saveCalls[0]!.session);
    expect(attemptCalls[0]).toMatchObject({ slug: 'kurs-sql' });
  });

  it('shuffles the options anew on every attempt and still scores the right one', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    const shown = () =>
      screen
        .getAllByRole('radio')
        .map((radio) => radio.closest('label')!.textContent);

    await startExam(user);
    expect(shown()).toEqual(['4', '5']);
    await solve(user, { first: '4', second: 'x' });
    random.mockReturnValue(0);
    await user.click(
      await screen.findByRole('button', { name: /Spróbuj ponownie/ }),
    );
    expect(shown()).toEqual(['5', '4']);
    await solve(user, { first: '4', second: 'Warsaw' });

    expect(await screen.findByText('Wynik: 2/2')).toBeVisible();
    await waitFor(() => expect(saveCalls).toHaveLength(2));
    expect(saveCalls.map((c) => c.score)).toEqual([1, 2]);
  });

  it('offers another attempt until the limit and then closes the exam', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    await startExam(user);

    await solve(user, { first: '5', second: 'x' });
    expect(
      await screen.findByRole('button', {
        name: 'Spróbuj ponownie (zostało: 1)',
      }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Spróbuj ponownie/ }));
    await solve(user, { first: '4', second: 'Warsaw' });

    expect(await screen.findByText('Wynik: 2/2')).toBeVisible();
    expect(
      await screen.findByText('Wykorzystano wszystkie powtórzenia.'),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Spróbuj ponownie/ }),
    ).toBeNull();
  });

  it('shows a finished exam without questions when no attempts are left', async () => {
    attemptsUsed = 2;
    render(<Markdown source={SOURCE} exam={host} />);

    expect(await screen.findByText('Egzamin zakończony')).toBeVisible();
    expect(
      screen.getByText(/Wykorzystano wszystkie powtórzenia \(2\/2\)/),
    ).toBeVisible();
    expect(screen.queryByText('1. 2+2?')).toBeNull();
  });

  it('counts a question as wrong when its time runs out and moves on', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Markdown source={SOURCE} exam={host} />);
    await startExam(user);

    await act(() => vi.advanceTimersByTimeAsync(11_000));

    expect(screen.getByText('Pytanie 2 z 2')).toBeVisible();
  });

  it('ends the exam when the total time runs out and saves it as timed out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <Markdown
        source={SOURCE.replace('question-time: 10', 'question-time: 40')}
        exam={host}
      />,
    );
    await startExam(user);

    await act(() => vi.advanceTimersByTimeAsync(30_000));
    await user.click(screen.getByRole('radio', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Zatwierdź i dalej' }));
    await act(() => vi.advanceTimersByTimeAsync(31_000));

    expect(await screen.findByText('Wynik: 1/2')).toBeVisible();
    expect(screen.getByText(/czas egzaminu minął/)).toBeVisible();
    await waitFor(() => expect(saveCalls).toHaveLength(1));
    expect(saveCalls[0]).toMatchObject({ score: 1, timedOut: true });
  });

  it('lets the reader retry when saving fails', async () => {
    saveAnswer = () => ({ code: 500, type: 'internal-server', message: 'x' });
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} exam={host} />);
    await startExam(user);
    await solve(user, { first: '4', second: 'Warsaw' });

    expect(await screen.findByText('Nie zapisano wyniku')).toBeVisible();
    saveAnswer = saved('account');
    await user.click(screen.getByRole('button', { name: 'Zapisz ponownie' }));

    expect(
      await screen.findByText('Wynik zapisany na Twoim koncie.'),
    ).toBeVisible();
  });

  it('works as a preview without saving when it has no reel', async () => {
    const user = userEvent.setup();
    render(<Markdown source={SOURCE} />);
    await user.click(screen.getByText('1. 2+2?'));
    await user.click(
      await screen.findByRole('button', { name: 'Zaczynam egzamin' }),
    );

    await solve(user, { first: '4', second: 'Warsaw' });

    expect(await screen.findByText('Wynik: 2/2')).toBeVisible();
    expect(
      screen.getByText(/podgląd: wynik nie jest zapisywany/),
    ).toBeVisible();
    expect(saveCalls).toHaveLength(0);
  });

  it('shows a readable error instead of an exam without its limits', () => {
    render(
      <Markdown
        source={
          '```exam\nattempts: 2\n---\ntype: text\nquestion: a?\nanswer: b\n```'
        }
        exam={host}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Błędna definicja egzaminu',
    );
    expect(screen.getByRole('alert')).toHaveTextContent('DURATION-MISSING');
    expect(screen.getByRole('alert')).toHaveTextContent('`duration:`');
  });

  it('numbers several exams of one reel for the server', async () => {
    const second = SOURCE.replace('2+2?', '3+3?').replace('- [x] 4', '- [x] 6');
    const user = userEvent.setup();
    render(<Markdown source={`${SOURCE}\n\n${second}`} exam={host} />);

    await screen.findByText('1. 3+3?');
    await user.click(screen.getByText('1. 3+3?'));

    await waitFor(() =>
      // Parallel requests: arrival order is not promised.
      expect(
        attemptCalls.map((c) => Number(c.exam)).sort((a, b) => a - b),
      ).toEqual([0, 1]),
    );
  });
});
