import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { vi } from 'vitest';

export const ADA = {
  id: '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a',
  email: 'ada@parka.test',
  displayName: 'Ada',
  avatarUrl: null as string | null,
};

export const BOB = {
  id: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b',
  email: 'bob@parka.test',
  displayName: null as string | null,
  avatarUrl: null as string | null,
};

export type TestAccount = typeof ADA | typeof BOB;

export const server = setupServer();

const failure = (code: number, message: string) =>
  HttpResponse.json({ code, type: 'error', message });

/**
 * Stateful session endpoints of one browser: switching and signing out change
 * what the next request answers, as the real server does.
 */
export const serveAccounts = (
  initial: TestAccount[] = [ADA, BOB],
  activeId: string | null = initial[0]?.id ?? null,
) => {
  const session = {
    accounts: [...initial],
    activeId,
    signedInIds: () => session.accounts.map(({ id }) => id),
  };
  server.use(
    http.get('/api/auth/me/', () => {
      const user = session.accounts.find(({ id }) => id === session.activeId);
      return user
        ? HttpResponse.json({ code: 200, user })
        : failure(401, 'No session');
    }),
    http.get('/api/auth/accounts/', () =>
      HttpResponse.json({
        code: 200,
        activeId: session.activeId,
        accounts: session.accounts.map(({ id, email, avatarUrl }) => ({
          userId: id,
          email,
          avatarUrl,
        })),
      }),
    ),
    http.post('/api/auth/switch/', async ({ request }) => {
      const { userId } = (await request.json()) as { userId: string };
      if (!session.signedInIds().includes(userId))
        return failure(401, 'Session expired');
      session.activeId = userId;
      return HttpResponse.json({ code: 200, activeId: userId });
    }),
    http.post('/api/auth/logout/', async ({ request }) => {
      const body = (await request.json()) as {
        all?: boolean;
        userId?: string;
      };
      const gone = body.userId ?? session.activeId;
      session.accounts = body.all
        ? []
        : session.accounts.filter(({ id }) => id !== gone);
      if (body.all || gone === session.activeId)
        session.activeId = session.accounts[0]?.id ?? null;
      return HttpResponse.json({ code: 200, location: '/sign-in/' });
    }),
  );
  return session;
};

/** Makes one endpoint answer with a failure until the next `serveAccounts`. */
export const breakEndpoint = (
  method: 'get' | 'post',
  path: 'accounts' | 'switch' | 'logout',
) =>
  server.use(
    http[method](`/api/auth/${path}/`, () => failure(500, 'Server is down')),
  );

/**
 * Holds every request to one endpoint until `release`, then lets the handlers
 * underneath answer.
 */
export const holdEndpoint = (
  method: 'get' | 'post',
  path: 'accounts' | 'switch' | 'logout',
) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http[method](`/api/auth/${path}/`, async () => {
      await gate;
      return undefined;
    }),
  );
  return () => release();
};

/** A push subscription of this device; `subscribed` tells if it survived. */
export const stubPush = () => {
  let active = true;
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      getRegistration: async () => ({
        pushManager: {
          getSubscription: async () =>
            active
              ? {
                  unsubscribe: async () => {
                    active = false;
                    return true;
                  },
                }
              : null,
        },
      }),
    },
  });
  return { subscribed: () => active };
};

export const removePush = () => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
};

/**
 * jsdom cannot navigate. Records full page loads while the URL stays live, so
 * the modal stack keeps reading it. Undo with `vi.unstubAllGlobals()`.
 */
export const stubPageLoads = () => {
  const real = window.location;
  const assign = vi.fn();
  const reload = vi.fn();
  vi.stubGlobal('location', {
    get href() {
      return real.href;
    },
    get origin() {
      return real.origin;
    },
    get pathname() {
      return real.pathname;
    },
    get search() {
      return real.search;
    },
    get hash() {
      return real.hash;
    },
    assign,
    reload,
  });
  return { assign, reload };
};
