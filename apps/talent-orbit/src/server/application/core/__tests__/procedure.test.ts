// @vitest-environment node
import { http } from 'msw';
import { z } from 'zod';

import {
  apiContext,
  authError,
  authServer,
  authUrl,
  authUser,
  respondWithUser,
  signedInCookie,
} from '@/__tests__/supabase-auth';
import type { KnownUser } from '@/server/domain/user';
import { withZodSchema } from '../../adapter/zod';
import { Forbidden } from '../error-handling';
import { privateProcedure, publicProcedure } from '../procedure';

beforeAll(() => authServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => authServer.resetHandlers());
afterAll(() => authServer.close());

const schema = withZodSchema({
  schema: () =>
    z.object({
      in: z.object({ name: z.string() }),
      out: z.object({ greeting: z.string() }),
    }),
});

const whoAmI = privateProcedure({ schema })({
  handler: async (_input, { user }) => ({
    greeting: `${user.username} <${user.email}>`,
  }),
});

const signedIn = () => apiContext({ cookie: signedInCookie() }).context;

describe('private procedure', () => {
  it('gives the handler the signed in user', async () => {
    authServer.use(
      respondWithUser(authUser({ metadata: { username: 'Jane' } })),
    );

    const result = await whoAmI({ name: 'x' }, signedIn());

    expect(result).toEqual({ greeting: 'Jane <jane@example.com>' });
  });

  it('calls a user without a username anonymous', async () => {
    authServer.use(respondWithUser(authUser({ metadata: { username: 42 } })));

    const result = await whoAmI({ name: 'x' }, signedIn());

    expect(result).toEqual({ greeting: 'Anonymous <jane@example.com>' });
  });

  it('refuses a visitor without a session', async () => {
    const result = await whoAmI({ name: 'x' }, apiContext().context);

    expect(result).toMatchObject({ code: 401, type: 'unauthorized' });
  });

  it('refuses a session the auth service no longer accepts', async () => {
    authServer.use(
      http.get(authUrl('/user'), () => authError('Token expired', 401)),
    );

    const result = await whoAmI({ name: 'x' }, signedIn());

    expect(result).toMatchObject({ code: 401 });
  });

  it('refuses a user without an email', async () => {
    authServer.use(respondWithUser(authUser({ email: null })));

    const result = await whoAmI({ name: 'x' }, signedIn());

    expect(result).toMatchObject({ code: 401 });
  });

  it('types the user for the handler', () => {
    privateProcedure({ schema })({
      handler: async (input, extra) => {
        expectTypeOf(input).toEqualTypeOf<{ name: string }>();
        expectTypeOf(extra.user).toEqualTypeOf<KnownUser>();

        return { greeting: input.name };
      },
    });
  });
});

describe('public procedure', () => {
  const greet = (handler: (name: string) => Promise<{ greeting: string }>) =>
    publicProcedure({ schema })({ handler: ({ name }) => handler(name) });

  it('runs without asking who the visitor is', async () => {
    const procedure = greet(async (name) => ({ greeting: `Hi ${name}` }));

    const result = await procedure({ name: 'Jane' }, apiContext().context);

    expect(result).toEqual({ greeting: 'Hi Jane' });
  });

  it('answers with the API error the handler threw', async () => {
    const procedure = greet(async () => {
      throw new Forbidden('Not yours');
    });

    const result = await procedure({ name: 'Jane' }, apiContext().context);

    expect(result).toEqual({
      code: 403,
      type: 'forbidden',
      message: 'Not yours',
    });
  });

  it('hides the details of an unexpected failure', async () => {
    const procedure = greet(async () => {
      throw new Error('connection string leaked');
    });

    const result = await procedure({ name: 'Jane' }, apiContext().context);

    expect(result).toEqual({
      code: 500,
      type: 'internal-server',
      message: 'Internal Server Error',
    });
  });

  it('offers no user to the handler', () => {
    publicProcedure({ schema })({
      handler: async (_input, extra) => {
        expectTypeOf(extra).not.toHaveProperty('user');

        return { greeting: '' };
      },
    });
  });
});
