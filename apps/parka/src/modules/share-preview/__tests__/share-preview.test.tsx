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

type Json = Record<string, unknown>;

const tree = {
  name: 'Kurs SQL dla zespołu',
  expiresAt: null,
  remainingViews: null,
  catalogs: [
    {
      id: 'c-1',
      name: 'Bazy danych',
      description: 'Wszystko o SQL',
      topics: [
        {
          id: 't-1',
          title: 'Joiny',
          description: 'Łączenie tabel',
          reels: [
            { id: 'r-1', body: '# Inner join\n\nTylko pasujące wiersze.' },
            { id: 'r-2', body: 'Left join zachowuje lewą stronę.' },
          ],
        },
        { id: 't-2', title: 'Indeksy', description: '', reels: [] },
      ],
    },
  ],
};

const calls: { body: Json; credentials: string }[] = [];
let answer: (body: Json) => Json = () => ({ code: 200, data: tree });
let delayMs = 0;

const server = setupServer(
  http.post('/api/share/open/', async ({ request }) => {
    const body = (await request.json()) as Json;
    calls.push({ body, credentials: request.credentials });
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    return HttpResponse.json(answer(body));
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  calls.length = 0;
  delayMs = 0;
  answer = () => ({ code: 200, data: tree });
  window.history.replaceState(null, '', '/share/kurs-sql/');
});

const PASSWORD_REQUIRED = {
  code: 401,
  type: 'password-required',
  message: 'Password required',
};

describe('public preview of a shared link', () => {
  it('shows the shared tree without any app chrome', async () => {
    render(<Main />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Kurs SQL dla zespołu',
      }),
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Bazy danych' })).toBeVisible();
    expect(screen.getByText('Joiny')).toBeVisible();
    expect(screen.getByText('Indeksy')).toBeVisible();
    // No navigation, no account: a public page.
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(
      screen.queryByRole('link', { name: /pulpit|ustawienia|wiedza/i }),
    ).toBeNull();
  });

  it('reads the address from the URL and sends it with no cookies', async () => {
    render(<Main />);
    await screen.findByText('Kurs SQL dla zespołu');

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      body: { slug: 'kurs-sql' },
      credentials: 'omit',
    });
    expect(calls[0]?.body).not.toHaveProperty('password');
  });

  it('renders reels as safe Markdown inside their lesson', async () => {
    render(<Main />);
    const lesson = (await screen.findByText('Joiny')).closest('details')!;

    expect(
      within(lesson).getByRole('heading', { name: 'Inner join' }),
    ).toBeInTheDocument();
    expect(
      within(lesson).getByText('Left join zachowuje lewą stronę.'),
    ).toBeInTheDocument();
    expect(within(lesson).getByText('2 rolek')).toBeVisible();
  });

  it('shows a skeleton while it loads', async () => {
    delayMs = 100;
    render(<Main />);

    expect(screen.getByRole('status', { name: 'Ładowanie' })).toBeVisible();
    expect(await screen.findByText('Kurs SQL dla zespołu')).toBeVisible();
    expect(screen.queryByRole('status', { name: 'Ładowanie' })).toBeNull();
  });

  it('says how many opens and how much time are left', async () => {
    answer = () => ({
      code: 200,
      data: {
        ...tree,
        remainingViews: 4,
        expiresAt: '2031-03-04T12:30:00.000Z',
      },
    });
    render(<Main />);

    expect(await screen.findByText(/Pozostało wejść: 4/)).toBeVisible();
    expect(screen.getByText(/Dostęp do/)).toBeVisible();
  });

  it('shows an empty note when nothing is left to see', async () => {
    answer = () => ({ code: 200, data: { ...tree, catalogs: [] } });
    render(<Main />);

    expect(await screen.findByText('Nic tu nie ma')).toBeVisible();
  });

  it('never renders owner data it should not know', async () => {
    answer = () => ({ code: 200, data: tree });
    render(<Main />);
    await screen.findByText('Kurs SQL dla zespołu');

    expect(document.body.textContent).not.toMatch(/userId|user_id|@/);
  });
});

describe('public preview: password', () => {
  const protectedLink = (body: Json) =>
    body.password === 'correct horse'
      ? { code: 200, data: tree }
      : body.password
        ? { code: 403, type: 'wrong-password', message: 'Wrong password' }
        : PASSWORD_REQUIRED;

  it('asks for the password and shows nothing else before it', async () => {
    answer = protectedLink;
    render(<Main />);

    const form = await screen.findByRole('heading', {
      name: 'Ten link jest chroniony',
    });
    expect(form).toBeVisible();
    expect(screen.queryByText('Kurs SQL dla zespołu')).toBeNull();
    expect(screen.queryByText('Joiny')).toBeNull();
  });

  it('opens with the right password', async () => {
    const user = userEvent.setup();
    answer = protectedLink;
    render(<Main />);

    await user.type(await screen.findByLabelText('Hasło'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Otwórz' }));

    expect(await screen.findByText('Kurs SQL dla zespołu')).toBeVisible();
    expect(calls.map((c) => c.body)).toEqual([
      { slug: 'kurs-sql' },
      { slug: 'kurs-sql', password: 'correct horse' },
    ]);
  });

  it('says so on a wrong password and lets the visitor try again', async () => {
    const user = userEvent.setup();
    answer = protectedLink;
    render(<Main />);

    const input = await screen.findByLabelText('Hasło');
    await user.type(input, 'nope');
    await user.click(screen.getByRole('button', { name: 'Otwórz' }));

    expect(await screen.findByText('Nieprawidłowe hasło.')).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Joiny')).toBeNull();

    await user.clear(input);
    await user.type(input, 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Otwórz' }));
    expect(await screen.findByText('Kurs SQL dla zespołu')).toBeVisible();
  });

  it('does not send an empty password', async () => {
    const user = userEvent.setup();
    answer = protectedLink;
    render(<Main />);
    await screen.findByLabelText('Hasło');

    await user.click(screen.getByRole('button', { name: 'Otwórz' }));

    expect(calls).toHaveLength(1);
  });

  it('keeps the password hidden until asked', async () => {
    const user = userEvent.setup();
    answer = protectedLink;
    render(<Main />);

    const input = await screen.findByLabelText('Hasło');
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Pokaż hasło' }));
    expect(input).toHaveAttribute('type', 'text');
  });

  it('blocks the form while the link is locked and says for how long', async () => {
    answer = () => ({
      code: 429,
      type: 'locked',
      retryAfter: 120,
      message: 'Too many wrong passwords. Try again later',
    });
    render(<Main />);

    expect(
      await screen.findByText('Link jest chwilowo zablokowany'),
    ).toBeVisible();
    expect(screen.getByText(/Spróbuj ponownie za 120 s/)).toBeVisible();
    expect(screen.queryByLabelText('Hasło')).toBeNull();
  });
});

describe('public preview: links that do not open', () => {
  it.each([
    [
      { code: 404, type: 'not-found', message: 'm' },
      'Nie znaleziono linku',
      'SHARE_NOT_FOUND',
    ],
    [
      { code: 410, type: 'gone', reason: 'expired', message: 'm' },
      'Link wygasł',
      'SHARE_EXPIRED',
    ],
    [
      { code: 410, type: 'gone', reason: 'exhausted', message: 'm' },
      'Limit wejść wyczerpany',
      'SHARE_EXHAUSTED',
    ],
  ])('explains %j', async (reply, title, code) => {
    answer = () => reply;
    render(<Main />);

    expect(await screen.findByRole('heading', { name: title })).toBeVisible();
    expect(screen.getByText(code)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Strona główna' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryByText('Kurs SQL dla zespołu')).toBeNull();
  });

  it('finds nothing at an address that cannot exist and asks the server nothing', async () => {
    window.history.replaceState(null, '', '/share/');
    render(<Main />);

    expect(
      await screen.findByRole('heading', { name: 'Nie znaleziono linku' }),
    ).toBeVisible();
    expect(calls).toHaveLength(0);
  });

  it('explains a failure of the connection and loads again on retry', async () => {
    const user = userEvent.setup();
    server.use(http.post('/api/share/open/', () => HttpResponse.error()));
    render(<Main />);

    expect(
      await screen.findByRole('heading', {
        name: 'Nie udało się otworzyć linku',
      }),
    ).toBeVisible();
    expect(screen.getByText('SHARE_LOAD')).toBeVisible();

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(await screen.findByText('Kurs SQL dla zespołu')).toBeVisible();
  });

  it('counts one view per visit even when the page renders again', async () => {
    const { rerender } = render(<Main />);
    await screen.findByText('Kurs SQL dla zespołu');

    rerender(<Main />);
    await waitFor(() => expect(calls).toHaveLength(1));
  });
});
