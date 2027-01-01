import {
  delay,
  http,
  HttpResponse,
  type DefaultBodyType,
  type StrictRequest,
} from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';

type Json = Record<string, unknown>;

export type Call = { method: string; url: string; body?: Json };

export const CATEGORIES = [
  { id: 'work', name: 'Praca', icon: 'briefcase', color: '#2563eb' },
  { id: 'home', name: 'Dom', icon: 'home', color: '#c2410c' },
  { id: 'health', name: 'Zdrowie', icon: 'heart', color: '#0d9488' },
  { id: 'learn', name: 'Nauka', icon: 'graduation', color: '#7c3aed' },
  { id: 'rest', name: 'Odpoczynek', icon: 'coffee', color: '#ca8a04' },
];

export const PRIORITIES = [
  { id: 'low', name: 'Niski', value: 2 },
  { id: 'medium', name: 'Średni', value: 5 },
  { id: 'high', name: 'Wysoki', value: 9 },
];

export const backlogTask = (overrides: Json = {}): Json => ({
  id: 'b-1',
  key: null,
  title: 'Umówić dentystę',
  description: null,
  categoryId: 'health',
  priorityId: 'medium',
  device: null,
  ...overrides,
});

export const template = (overrides: Json = {}): Json => ({
  id: 'tpl-1',
  title: 'Cotygodniowy raport',
  description: 'Zebrać liczby z tygodnia',
  categoryId: 'work',
  priorityId: 'high',
  at: '09:30',
  ...overrides,
});

export const task = (overrides: Json = {}): Json => ({
  id: 't-1',
  key: null,
  title: 'Raport miesięczny',
  description: null,
  categoryId: 'work',
  priorityId: 'high',
  day: '2026-10-20',
  at: '09:00',
  done: false,
  inProgress: false,
  statusId: null,
  device: null,
  recurringId: null,
  recurringInterval: null,
  occurrenceDate: null,
  ...overrides,
});

const FAILURE = {
  code: 500,
  type: 'internal-server',
  message: 'Database unavailable',
};

/**
 * In-memory stand-in for `/api/time/**`: answers like the real endpoints and
 * records every call. Not the real server, only its public contract.
 */
export const setupTimeBackend = () => {
  const calls: Call[] = [];
  let created = 0;
  /** Like the server: a prefix plus a running number, set once on create. */
  const nextKey = () => `TST-${++created}`;
  const state = {
    tasks: [] as Json[],
    backlog: [] as Json[],
    categories: [...CATEGORIES] as Json[],
    priorities: [...PRIORITIES] as Json[],
    templates: [] as Json[],
    /** Steps between open and done, like the server's default. */
    statuses: [{ id: 'in_progress', name: 'W trakcie' }] as Json[],
    failWrites: false,
    /** What the user set for the creating device; the server adds it on create. */
    deviceProfile: null as Json | null,
    failReads: false,
    /** What a failing read answers; defaults to a server error. */
    readFailure: FAILURE as Json,
    delayMs: 0,
    /** Reads wait for this; set it with `holdReads`. */
    readGate: null as Promise<void> | null,
    /** Slows task creation, to see the app before the server answers. */
    createDelayMs: 0,
    /** Slows task updates, to see the app before the server answers. */
    updateDelayMs: 0,
    /** Files per task id; the real server keeps them in storage. */
    attachments: {} as Record<string, Json[]>,
    failAttachmentReads: false,
    failAttachmentWrites: false,
    /** Comments per task id (newest first) and who owns the account. */
    comments: {} as Record<string, Json[]>,
    owner: { name: 'Anna Kowalska', avatarUrl: null } as Json,
    /** History entries per task id (newest first), read only like the server. */
    history: {} as Record<string, Json[]>,
    failHistoryReads: false,
    /** Moves between days (task id and instant), newest first. */
    moves: [] as Json[],
    failCommentReads: false,
    failCommentWrites: false,
    /** What a failing comment write answers; defaults to a server error. */
    commentFailure: null as Json | null,
    /** Slows comment writes, to see the app before the server answers. */
    commentDelayMs: 0,
    /** Slows file uploads, to cancel one in flight. */
    uploadDelayMs: 0,
    uploadResult: {
      id: 'a-new',
      name: 'file',
      size: 1,
      mime: 'text/plain',
      status: 'ready',
    } as Json,
  };

  const record = async (
    request: StrictRequest<DefaultBodyType>,
  ): Promise<Json | undefined> => {
    const text = request.method === 'GET' ? '' : await request.clone().text();
    const body = text ? (JSON.parse(text) as Json) : undefined;
    calls.push({ method: request.method, url: request.url, body });
    return body;
  };

  const withProfile = (body: Json): Json =>
    state.deviceProfile && body.device
      ? {
          ...body,
          device: { ...(body.device as Json), ...state.deviceProfile },
        }
      : body;

  const server = setupServer(
    // The view headline asks how many devices write to the account. Not a time
    // call, so it stays out of `calls`.
    http.get('/api/settings/', () =>
      HttpResponse.json({
        code: 200,
        data: {
          profile: { name: 'Anna' },
          notifications: {
            push: false,
            email: false,
            limitWarnings: false,
            receiptConfirmations: false,
            limitAlerts: false,
          },
          devices: [],
        },
      }),
    ),
    http.get('/api/time/', async ({ request }) => {
      await record(request);
      if (state.delayMs) await delay(state.delayMs);
      await state.readGate;
      if (state.failReads) return HttpResponse.json(state.readFailure);
      const url = new URL(request.url);
      const from = url.searchParams.get('from');
      const to = url.searchParams.get('to') ?? '';
      return HttpResponse.json({
        code: 200,
        data: {
          categories: state.categories,
          priorities: state.priorities,
          statuses: state.statuses,
          // Like the server: without `from` every task with a day comes back.
          tasks: state.tasks.filter(
            (t) =>
              from === null ||
              ((t.day as string) >= from && (t.day as string) <= to),
          ),
          backlog: state.backlog,
          templates: state.templates,
        },
      });
    }),
    http.get(
      '/api/time/tasks/:id/attachments/',
      async ({ request, params }) => {
        calls.push({ method: 'GET', url: request.url });
        if (state.failAttachmentReads) return HttpResponse.json(FAILURE);
        return HttpResponse.json({
          code: 200,
          data: state.attachments[params.id as string] ?? [],
        });
      },
    ),
    http.post(
      '/api/time/tasks/:id/attachments/',
      async ({ request, params }) => {
        calls.push({ method: 'POST', url: request.url });
        if (state.uploadDelayMs) await delay(state.uploadDelayMs);
        if (state.failAttachmentWrites) return HttpResponse.json(FAILURE);

        // jsdom files do not survive the fetch form encoder: the test says
        // what the server would have stored.
        const added = state.uploadResult;
        const id = params.id as string;
        state.attachments[id] = [...(state.attachments[id] ?? []), added];
        return HttpResponse.json({ code: 201, data: added });
      },
    ),
    http.delete('/api/time/attachments/:id/', async ({ request, params }) => {
      calls.push({ method: 'DELETE', url: request.url });
      if (state.failAttachmentWrites) return HttpResponse.json(FAILURE);
      for (const key of Object.keys(state.attachments))
        state.attachments[key] = state.attachments[key]!.filter(
          (item) => item.id !== params.id,
        );
      return HttpResponse.json({ code: 200, ok: true });
    }),
    // Not recorded in `calls`: statistics read it beside every task read.
    http.get('/api/time/moves/', () => {
      return HttpResponse.json({ code: 200, data: { items: state.moves } });
    }),
    http.get('/api/time/tasks/:id/history/', async ({ request, params }) => {
      calls.push({ method: 'GET', url: request.url });
      if (state.failHistoryReads) return HttpResponse.json(FAILURE);
      return HttpResponse.json({
        code: 200,
        data: { items: state.history[params.id as string] ?? [] },
      });
    }),
    http.get('/api/time/tasks/:id/comments/', async ({ request, params }) => {
      calls.push({ method: 'GET', url: request.url });
      if (state.failCommentReads) return HttpResponse.json(FAILURE);
      return HttpResponse.json({
        code: 200,
        data: {
          owner: state.owner,
          items: state.comments[params.id as string] ?? [],
        },
      });
    }),
    http.post('/api/time/tasks/:id/comments/', async ({ request, params }) => {
      const body = await record(request);
      if (state.commentDelayMs) await delay(state.commentDelayMs);
      if (state.failCommentWrites)
        return HttpResponse.json(state.commentFailure ?? FAILURE);
      const id = params.id as string;
      const saved = {
        id: `c-${(state.comments[id]?.length ?? 0) + 1}`,
        body: body!.body,
        createdAt: '2026-10-31T10:00:00.000Z',
        editedAt: null,
        bot: null,
      };
      state.comments[id] = [saved, ...(state.comments[id] ?? [])];
      return HttpResponse.json({ code: 201, data: saved });
    }),
    http.put('/api/time/comments/:id/', async ({ request, params }) => {
      const body = await record(request);
      if (state.commentDelayMs) await delay(state.commentDelayMs);
      if (state.failCommentWrites)
        return HttpResponse.json(state.commentFailure ?? FAILURE);
      let saved: Json | undefined;
      for (const key of Object.keys(state.comments))
        state.comments[key] = state.comments[key]!.map((c) => {
          if (c.id !== params.id) return c;
          saved = {
            ...c,
            body: body!.body,
            editedAt: '2026-10-31T11:00:00.000Z',
          };
          return saved;
        });
      return HttpResponse.json({ code: 200, data: saved });
    }),
    http.delete('/api/time/comments/:id/', async ({ request, params }) => {
      await record(request);
      if (state.commentDelayMs) await delay(state.commentDelayMs);
      if (state.failCommentWrites)
        return HttpResponse.json(state.commentFailure ?? FAILURE);
      for (const key of Object.keys(state.comments))
        state.comments[key] = state.comments[key]!.filter(
          (c) => c.id !== params.id,
        );
      return HttpResponse.json({ code: 200, ok: true });
    }),
    http.post('/api/time/backlog/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      const saved = { ...body!, key: nextKey() };
      state.backlog.push(saved);
      return HttpResponse.json({ code: 201, data: withProfile(saved) });
    }),
    http.put('/api/time/backlog/:id/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.backlog = state.backlog.map((t) => (t.id === body!.id ? body! : t));
      return HttpResponse.json({ code: 200, data: body });
    }),
    // A plain task leaves the board and keeps its id.
    http.post('/api/time/backlog/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      const full = state.tasks.find((t) => t.id === params.id)!;
      const rest = {
        id: full.id,
        key: full.key,
        title: full.title,
        description: full.description,
        categoryId: full.categoryId,
        priorityId: full.priorityId,
        device: full.device,
      };
      state.tasks = state.tasks.filter((t) => t.id !== params.id);
      state.backlog.push(rest);
      return HttpResponse.json({ code: 200, data: rest });
    }),
    http.post('/api/time/tasks/', async ({ request }) => {
      const body = await record(request);
      if (state.createDelayMs) await delay(state.createDelayMs);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      const saved = { ...body!, key: nextKey() };
      state.tasks.push(saved);
      return HttpResponse.json({ code: 201, data: withProfile(saved) });
    }),
    http.put('/api/time/tasks/:id/', async ({ request }) => {
      const body = await record(request);
      if (state.updateDelayMs) await delay(state.updateDelayMs);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      // Like the server, a changed day leaves a move behind (newest first).
      const before = state.tasks.find((t) => t.id === body!.id);
      if (before && before.day !== body!.day)
        state.moves = [
          { taskId: body!.id, at: new Date().toISOString() },
          ...state.moves,
        ];
      // Giving a backlog task a day moves it onto the board.
      state.backlog = state.backlog.filter((t) => t.id !== body!.id);
      state.tasks = state.tasks.some((t) => t.id === body!.id)
        ? state.tasks.map((t) => (t.id === body!.id ? body! : t))
        : [...state.tasks, body!];
      return HttpResponse.json({ code: 200, data: body });
    }),
    http.delete('/api/time/tasks/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.tasks = state.tasks.filter((t) => t.id !== params.id);
      state.backlog = state.backlog.filter((t) => t.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
    // The server turns the rule's first occurrence into a plain task.
    http.post('/api/time/recurring/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.tasks.push(
        task({
          id: `${body!.id as string}:${body!.startDate as string}`,
          title: body!.title,
          description: body!.description ?? null,
          categoryId: body!.categoryId,
          priorityId: body!.priorityId,
          day: body!.startDate,
          at: body!.at,
          recurringId: body!.id,
          occurrenceDate: body!.startDate,
        }),
      );
      return HttpResponse.json({ code: 201, data: body });
    }),
    http.delete('/api/time/recurring/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.tasks = state.tasks.map((t) =>
        t.recurringId === params.id ? { ...t, recurringId: null } : t,
      );
      return HttpResponse.json({ code: 200, ok: true });
    }),
    http.post('/api/time/categories/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.categories.push(body!);
      return HttpResponse.json({ code: 201, data: body });
    }),
    http.put('/api/time/categories/:id/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.categories = state.categories.map((c) =>
        c.id === body!.id ? body! : c,
      );
      return HttpResponse.json({ code: 200, data: body });
    }),
    // A category that tasks still use stays, like the foreign key does.
    http.delete('/api/time/categories/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      if (state.tasks.some((t) => t.categoryId === params.id))
        return HttpResponse.json({
          code: 409,
          type: 'conflict',
          message: 'Still referenced by other records',
        });
      state.categories = state.categories.filter((c) => c.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
    http.put('/api/time/statuses/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.statuses = body!.statuses as Json[];
      return HttpResponse.json({ code: 200, data: body });
    }),
    http.put('/api/time/priorities/:id/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.priorities = state.priorities.map((p) =>
        p.id === body!.id ? body! : p,
      );
      return HttpResponse.json({ code: 200, data: body });
    }),
    // A priority that tasks still use stays, like the foreign key does.
    http.delete('/api/time/priorities/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      if (state.tasks.some((t) => t.priorityId === params.id))
        return HttpResponse.json({
          code: 409,
          type: 'conflict',
          message: 'Still referenced by other records',
        });
      state.priorities = state.priorities.filter((p) => p.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
    http.post('/api/time/templates/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.templates.push(body!);
      return HttpResponse.json({ code: 201, data: body });
    }),
    http.put('/api/time/templates/:id/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.templates = state.templates.map((t) =>
        t.id === body!.id ? body! : t,
      );
      return HttpResponse.json({ code: 200, data: body });
    }),
    http.delete('/api/time/templates/:id/', async ({ request, params }) => {
      await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.templates = state.templates.filter((t) => t.id !== params.id);
      return HttpResponse.json({ code: 200, ok: true });
    }),
    http.post('/api/time/priorities/', async ({ request }) => {
      const body = await record(request);
      if (state.failWrites) return HttpResponse.json(FAILURE);
      state.priorities.push(body!);
      return HttpResponse.json({ code: 201, data: body });
    }),
  );

  beforeEach(() => {
    calls.length = 0;
    created = 0;
    state.createDelayMs = 0;
    state.updateDelayMs = 0;
    state.statuses = [{ id: 'in_progress', name: 'W trakcie' }];
    state.tasks = [];
    state.backlog = [];
    state.categories = [...CATEGORIES];
    state.priorities = [...PRIORITIES];
    state.templates = [];
    state.failWrites = false;
    state.deviceProfile = null;
    state.failReads = false;
    state.readFailure = FAILURE;
    state.delayMs = 0;
    state.readGate = null;
    state.attachments = {};
    state.failAttachmentReads = false;
    state.failAttachmentWrites = false;
    state.comments = {};
    state.history = {};
    state.moves = [];
    state.failHistoryReads = false;
    state.failCommentReads = false;
    state.failCommentWrites = false;
    state.commentFailure = null;
    state.commentDelayMs = 0;
    state.uploadDelayMs = 0;
    state.owner = { name: 'Anna Kowalska', avatarUrl: null };
  });
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  return {
    state,
    statuses: (statuses: Json[]) => {
      state.statuses = statuses;
    },
    seed: (tasks: Json[]) => {
      state.tasks = [...tasks];
    },
    seedTemplates: (templates: Json[]) => {
      state.templates = [...templates];
    },
    seedBacklog: (tasks: Json[]) => {
      state.backlog = [...tasks];
    },
    calls,
    /** Keeps reads unanswered until the returned function is called. */
    holdReads: (): (() => void) => {
      const gate = Promise.withResolvers<void>();
      state.readGate = gate.promise;
      return () => gate.resolve();
    },
    writes: () => calls.filter((call) => call.method !== 'GET'),
    reads: () => calls.filter((call) => call.method === 'GET'),
  };
};
