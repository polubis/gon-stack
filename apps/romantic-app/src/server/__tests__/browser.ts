import type { APIContext, APIRoute } from 'astro';

const ORIGIN = 'http://localhost:4321';

type Send = {
  path: string;
  method?: 'GET' | 'POST';
  body?: BodyInit;
  contentType?: string;
};

/** Calls API routes the way a browser does, keeping cookies between calls. */
export const createBrowser = () => {
  const jar = new Map<string, string>();

  const send = (
    route: APIRoute,
    { path, method = 'POST', body, contentType }: Send,
  ) => {
    const headers = new Headers();
    if (contentType) headers.set('Content-Type', contentType);
    if (jar.size > 0) {
      headers.set(
        'Cookie',
        [...jar]
          .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
          .join('; '),
      );
    }

    return route({
      request: new Request(`${ORIGIN}${path}`, { method, headers, body }),
      params: {},
      cookies: {
        set: (name: string, value: string) => {
          if (value) jar.set(name, value);
          else jar.delete(name);
        },
      },
    } as unknown as APIContext) as Promise<Response>;
  };

  return {
    send,
    postJson: (route: APIRoute, path: string, body: unknown) =>
      send(route, {
        path,
        body: JSON.stringify(body),
        contentType: 'application/json',
      }),
  };
};
