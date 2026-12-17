import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach } from 'vitest';
import {
  catalog,
  reel,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';
import { renderKnowledge } from './render-knowledge';

export type Json = Record<string, unknown>;

export const backend = setupKnowledgeBackend();

export const share = (overrides: Json = {}): Json => ({
  id: 's-1',
  slug: 'kurs-angielskiego',
  name: 'Kurs dla zespołu',
  hasPassword: false,
  expiresAt: null,
  maxViews: null,
  viewCount: 0,
  createdAt: '2026-10-10T10:00:00.000Z',
  catalogIds: ['k-en'],
  topicIds: [],
  reelIds: [],
  reelTopics: {},
  ...overrides,
});

/** In-memory `/api/knowledge/shares/`: answers like the endpoints and records writes. */
export const sharesApi = {
  rows: [] as Json[],
  writes: [] as { method: string; url: string; body?: Json }[],
  fail: false,
  failRead: false,
  takenSlug: null as string | null,
  writeHold: null as Promise<void> | null,
};

export const FAILURE = {
  code: 500,
  type: 'internal-server',
  message: 'Database unavailable',
};

beforeEach(() => {
  sharesApi.rows = [];
  sharesApi.writes = [];
  sharesApi.fail = false;
  sharesApi.failRead = false;
  sharesApi.takenSlug = null;
  sharesApi.writeHold = null;
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', reelCount: 2 }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, reelCount: 0 }),
  ];
  backend.state.reels = [
    reel({ id: 'r-1', topicId: 't-1', body: '# Run out of' }),
    reel({ id: 'r-2', topicId: 't-1', body: '# Give up', position: 1 }),
  ];
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', name: 'SQL', position: 1 }),
  ];
  backend.server.use(
    http.get('/api/knowledge/shares/', () =>
      HttpResponse.json(
        sharesApi.failRead
          ? FAILURE
          : { code: 200, data: { shares: sharesApi.rows } },
      ),
    ),
    http.post('/api/knowledge/shares/', async ({ request }) => {
      const body = (await request.json()) as Json;
      sharesApi.writes.push({ method: 'POST', url: request.url, body });
      await sharesApi.writeHold;
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      if (body.slug && body.slug === sharesApi.takenSlug)
        return HttpResponse.json({
          code: 409,
          type: 'conflict',
          message: 'Address already taken',
        });
      const saved = share({
        id: `srv-${sharesApi.rows.length + 1}`,
        name: body.name,
        slug: body.slug || 'losowy-adres-1234',
        hasPassword: (body.password as Json).action === 'set',
        expiresAt: body.expiresAt,
        maxViews: body.maxViews,
        catalogIds: body.catalogIds,
        topicIds: body.topicIds,
        reelIds: body.reelIds,
      });
      sharesApi.rows.unshift(saved);
      return HttpResponse.json({ code: 201, data: saved });
    }),
    http.put('/api/knowledge/shares/:id/', async ({ request, params }) => {
      const body = (await request.json()) as Json;
      sharesApi.writes.push({ method: 'PUT', url: request.url, body });
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      sharesApi.rows = sharesApi.rows.map((r) =>
        r.id === params.id ? { ...r, ...body, slug: body.slug || r.slug } : r,
      );
      return HttpResponse.json({
        code: 200,
        data: sharesApi.rows.find((r) => r.id === params.id),
      });
    }),
    http.delete('/api/knowledge/shares/:id/', ({ request, params }) => {
      sharesApi.writes.push({ method: 'DELETE', url: request.url });
      if (sharesApi.fail) return HttpResponse.json(FAILURE);
      sharesApi.rows = sharesApi.rows.filter((r) => r.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
  );
});

export const openShares = async (user: ReturnType<typeof userEvent.setup>) => {
  renderKnowledge();
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  await user.click(
    await screen.findByRole('menuitem', { name: 'Udostępnione' }),
  );
  return within(await screen.findByRole('dialog', { name: 'Udostępnione' }));
};

export const openForm = async (
  user: ReturnType<typeof userEvent.setup>,
  list: ReturnType<typeof within>,
) => {
  await user.click(list.getByRole('button', { name: 'Dodaj' }));
  return within(await screen.findByRole('dialog', { name: 'Nowy link' }));
};
