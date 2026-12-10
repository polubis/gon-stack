import { defineMiddleware } from 'astro:middleware';

/** `/share/<slug>/` is one static page; the slug is read in the browser. */
const SHARE_ADDRESS = /^\/share\/[^/]+\/?$/;
const SHARE_SHELL = '/share/';

/** The shell itself is `noindex` too; private links must never be listed or kept. */
const privateHeaders = (headers: Headers): Headers => {
  const next = new Headers(headers);
  next.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next.set('Referrer-Policy', 'no-referrer');
  next.set('Cache-Control', 'no-store');
  return next;
};

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.siteDomain = context.site?.toString().replace(/\/$/, '') ?? '';

  if (SHARE_ADDRESS.test(context.url.pathname)) {
    // Loaded here: prerendering runs in Node, where the module does not exist.
    const { env } = await import('cloudflare:workers');
    // Dev renders every page on demand (no asset binding); a build only has the file, not a route.
    if (!env.ASSETS) return context.rewrite(SHARE_SHELL);
    const shell = await env.ASSETS.fetch(new URL(SHARE_SHELL, context.url));
    return new Response(shell.body, {
      status: shell.status,
      headers: privateHeaders(shell.headers),
    });
  }

  return next();
});
