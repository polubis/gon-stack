import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { READERS } from '../integration/repository';

const failure = (message: string) => HttpResponse.json({ code: 500, message });

const server = setupServer();
const signal = () => new AbortController().signal;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('dashboard repository', () => {
  it('reads the notifications with their unread count', async () => {
    let limit: string | null = null;
    server.use(
      http.get('/api/notifications/', ({ request }) => {
        limit = new URL(request.url).searchParams.get('limit');
        return HttpResponse.json({
          code: 200,
          unread: 4,
          data: [
            {
              id: 'n-1',
              title: 'Limit',
              body: 'Prawie',
              createdAt: '2026-10-10T08:00:00.000Z',
              read: false,
            },
          ],
        });
      }),
    );

    const { unread, recent } = await READERS.notifications(signal());

    expect(unread).toBe(4);
    expect(recent.map((n) => n.id)).toEqual(['n-1']);
    expect(limit).not.toBeNull();
  });

  it('fails the notifications reader with the server message', async () => {
    server.use(
      http.get('/api/notifications/', () => failure('Brak powiadomień')),
    );

    await expect(READERS.notifications(signal())).rejects.toThrow(
      'Brak powiadomień',
    );
  });

  it('fails the finance reader with the server message', async () => {
    server.use(http.get('/api/finance/', () => failure('Brak finansów')));

    await expect(READERS.finance(signal())).rejects.toThrow('Brak finansów');
  });

  it('asks the time reader for a window around today', async () => {
    let query: URLSearchParams | undefined;
    server.use(
      http.get('/api/time/', ({ request }) => {
        query = new URL(request.url).searchParams;
        return HttpResponse.json({
          code: 200,
          data: { tasks: [], backlog: [], categories: [] },
        });
      }),
    );

    const time = await READERS.time(signal());

    const [from, to] = [query?.get('from') ?? '', query?.get('to') ?? ''];
    expect(from < to).toBe(true);
    expect(from).not.toBe('');
    expect(time.week).toHaveLength(7);
  });

  it('fails the time reader with the server message', async () => {
    server.use(http.get('/api/time/', () => failure('Brak czasu')));

    await expect(READERS.time(signal())).rejects.toThrow('Brak czasu');
  });

  it('fails the knowledge reader with the server message', async () => {
    server.use(http.get('/api/knowledge/', () => failure('Brak wiedzy')));

    await expect(READERS.knowledge(signal())).rejects.toThrow('Brak wiedzy');
  });
});
