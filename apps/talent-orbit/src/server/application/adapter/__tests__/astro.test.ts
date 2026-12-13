// @vitest-environment node
import type { APIContext } from 'astro';

import { apiContext } from '@/__tests__/supabase-auth';
import { astroAdapter } from '../astro';

const echo = astroAdapter(async (input) => ({ code: 200, input }));

const received = async (context: APIContext) => {
  const response = await echo(context);
  const { input } = (await response.json()) as { input: unknown };

  return input;
};

const post = (body: BodyInit, contentType?: string) =>
  apiContext({
    body,
    headers: contentType ? { 'content-type': contentType } : {},
  }).context;

describe('request input', () => {
  it('merges query, route params and body, the body winning', async () => {
    const { context } = apiContext({
      url: 'http://localhost/api?page=2&id=query',
      body: new URLSearchParams({ name: 'Jane' }),
    });
    context.params.id = 'route';

    expect(await received(context)).toEqual({
      page: '2',
      id: 'route',
      name: 'Jane',
    });
  });

  it.each(['GET', 'HEAD'])('takes only the query of a %s', async (method) => {
    const input = vi.fn(async () => ({ code: 200 }));
    const { context } = apiContext({
      method,
      url: 'http://localhost/api?code=abc',
    });

    await astroAdapter(input)(context);

    expect(input).toHaveBeenCalledWith({ code: 'abc' }, context);
  });

  it('reads a JSON object body', async () => {
    const context = post('{"name":"Jane"}', 'application/json');

    expect(await received(context)).toEqual({ name: 'Jane' });
  });

  it.each(['application/json', 'text/plain'])(
    'keeps a JSON list sent as %s under "body"',
    async (contentType) => {
      const context = post('[1,2]', contentType);

      expect(await received(context)).toEqual({ body: [1, 2] });
    },
  );

  it('reads a multipart form', async () => {
    const form = new FormData();
    form.set('name', 'Jane');

    expect(await received(post(form))).toEqual({ name: 'Jane' });
  });

  it('reads JSON sent as plain text', async () => {
    const context = post('{"name":"Jane"}', 'text/plain');

    expect(await received(context)).toEqual({ name: 'Jane' });
  });

  it('keeps other text under "body"', async () => {
    const context = post('just words', 'text/plain');

    expect(await received(context)).toEqual({ body: 'just words' });
  });

  it.each([
    { name: 'a broken JSON body', body: '{oops', type: 'application/json' },
    { name: 'an empty body', body: '', type: 'text/plain' },
  ])('treats $name as no input', async ({ body, type }) => {
    expect(await received(post(body, type))).toEqual({});
  });
});

describe('response', () => {
  const answer = (result: { code: number; location?: string }) =>
    astroAdapter(async () => result)(apiContext().context);

  it('redirects when the result carries a location', async () => {
    const response = await answer({ code: 303, location: '/dashboard/' });

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/dashboard/');
    expect(await response.text()).toBe('');
  });

  it.each([
    { name: 'an error', result: { code: 404 } },
    { name: 'a success', result: { code: 200, location: '/elsewhere/' } },
  ])('answers $name as JSON with its status', async ({ result }) => {
    const response = await answer(result);

    expect(response.status).toBe(result.code);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(await response.json()).toEqual(result);
  });
});
