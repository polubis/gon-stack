import { describe, expect, it, vi } from 'vitest';
import { issueMcpToken } from '../../domain/mcp-token';
import {
  McpAuthError,
  McpInputError,
  type McpGateway,
  type UploadGateway,
  type UploadTarget,
} from '../gateway';
import { handleMcpRequest, handleMcpUpload } from '../http';
import { createRateLimiter } from '../rate-limit';

const URL_ = 'https://parka.test/api/mcp/';
const TOKEN = 'parka_mcp_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';

const TASK = {
  id: 't-1',
  key: 'QXT-7',
  title: 'Pay rent',
  description: null,
  status: 'open',
  statusName: 'Do zrobienia',
  day: '2026-10-24',
  at: null,
  categoryId: 'home',
  categoryName: 'Dom',
  priorityId: 'high',
  priorityName: 'Wysoki',
  priorityValue: 9,
  recurring: false,
};

const TICKET = `parka_up_${'a1'.repeat(32)}`;

const ATTACHMENT = {
  id: '0bc01207-5250-4718-a917-8041238c93d2',
  name: 'umowa.pdf',
  size: 2048,
  mime: 'application/pdf',
};

const COMMENT = {
  id: '5d1f7f0e-3b6a-4a3e-9d52-2f6a7c1b9e11',
  body: 'Done by the bot',
  createdAt: '2026-10-31T10:00:00.000Z',
  editedAt: null,
  author: 'bot',
  botName: 'Claude Desktop',
  botRef: '0b9a4a52',
};

const HISTORY_ENTRY = {
  id: '8f0c2b7e-6a43-4c1e-8d55-0e1f2a3b4c5d',
  kind: 'updated',
  field: 'title',
  from: 'Old',
  to: 'New',
  at: '2026-11-10T10:00:00.000Z',
  author: 'bot',
  botName: 'Claude Desktop',
  botRef: '0b9a4a52',
};

const K = {
  category: 'c0a1c0a1-0000-4000-8000-00000000ca01',
  catalog: 'c0a1c0a1-0000-4000-8000-00000000c001',
  tag: 'c0a1c0a1-0000-4000-8000-00000000a001',
  topic: 'c0a1c0a1-0000-4000-8000-00000000d001',
  reel: 'c0a1c0a1-0000-4000-8000-00000000e001',
};

const KNOWLEDGE_TOPIC = {
  id: K.topic,
  catalogId: K.catalog,
  title: 'RLS',
  description: '',
  position: 0,
  studyDay: '2026-11-18',
  inBacklog: false,
  tagIds: [K.tag],
  reelCount: 1,
  doneCount: 0,
  createdAt: '2026-11-18T08:00:00.000Z',
  updatedAt: '2026-11-18T08:00:00.000Z',
};

const KNOWLEDGE_REEL = {
  id: K.reel,
  topicId: K.topic,
  body: '# Policies',
  position: 0,
  mediaKind: null,
  done: false,
  createdAt: '2026-11-18T08:00:00.000Z',
  updatedAt: '2026-11-18T08:00:00.000Z',
};

const KNOWLEDGE_CATEGORY = {
  id: K.category,
  name: 'Backend',
  color: '#6366f1',
  position: 0,
  catalogCount: 1,
};

const KNOWLEDGE_CATALOG = {
  id: K.catalog,
  categoryId: K.category,
  name: 'Supabase',
  description: '',
  position: 0,
  topicCount: 1,
};

type RpcJson = {
  error: { code: number };
  result: {
    isError?: boolean;
    content: { text: string }[];
    structuredContent: {
      items: unknown[];
      nextCursor: string | null;
      status: string;
    };
    protocolVersion: string;
    capabilities: { tools?: unknown };
    serverInfo: { name: string };
    tools: unknown[];
  };
};

type Calls = { name: string; args: unknown[] }[];

/** In-memory stand-in for the database: one valid token, one task. */
const fakeGateway = (
  calls: Calls,
  valid = true,
  notices: string[] = [],
  failNotice = false,
): McpGateway => {
  const guard = async () => {
    if (!valid) throw new McpAuthError();
  };
  const record = async (name: string, ...args: unknown[]) => {
    await guard();
    calls.push({ name, args });
  };
  return {
    authenticate: guard,
    notifyChange: async (domain) => {
      await guard();
      if (failNotice) throw new Error('realtime down');
      notices.push(domain);
    },
    listTasks: async (q) => {
      await record('listTasks', q);
      return { items: [TASK], nextOffset: q.offset === 0 ? 25 : null };
    },
    getTask: async (id) => {
      await record('getTask', id);
      return id === TASK.id ? TASK : null;
    },
    setTaskStatus: async (id, status) => {
      await record('setTaskStatus', id, status);
      return id === TASK.id ? { ...TASK, status } : null;
    },
    createTask: async (t) => {
      await record('createTask', t);
      return { ...TASK, id: 't-new', title: t.title, day: t.day };
    },
    updateTask: async (id, patch) => {
      await record('updateTask', id, patch);
      return id === TASK.id ? { ...TASK, ...patch } : null;
    },
    deleteTask: async (id) => {
      await record('deleteTask', id);
      return id === TASK.id;
    },
    listCategories: async () => {
      await record('listCategories');
      return { items: [] };
    },
    createCategory: async (c) => {
      await record('createCategory', c);
      return { id: 'c-1', ...c, taskCount: 0 };
    },
    updateCategory: async (id, patch) => {
      await record('updateCategory', id, patch);
      return null;
    },
    deleteCategory: async (id) => {
      await record('deleteCategory', id);
      throw new McpInputError('category is in use');
    },
    listStatuses: async () => {
      await record('listStatuses');
      return {
        items: [
          { id: 'open', name: 'Do zrobienia', kind: 'open' },
          { id: 'tstatus-review', name: 'Review', kind: 'step' },
          { id: 'done', name: 'Zrobione', kind: 'done' },
        ],
      };
    },
    listPriorities: async () => {
      await record('listPriorities');
      return { items: [] };
    },
    createPriority: async (p) => {
      await record('createPriority', p);
      return { id: 'p-1', ...p };
    },
    listExpenses: async (q) => {
      await record('listExpenses', q);
      return { items: [], nextOffset: null };
    },
    getExpense: async (id) => {
      await record('getExpense', id);
      return null;
    },
    listTaskAttachments: async (taskId) => {
      await record('listTaskAttachments', taskId);
      return taskId === TASK.id ? { items: [ATTACHMENT] } : null;
    },
    requestAttachmentUpload: async (taskId, file) => {
      await record('requestAttachmentUpload', taskId, file.name, file.mime);
      return taskId === TASK.id
        ? { ticket: TICKET, expiresAt: '2026-11-13T10:05:00.000Z' }
        : null;
    },
    listTaskComments: async (taskId) => {
      await record('listTaskComments', taskId);
      return taskId === 't-1' ? { items: [COMMENT] } : null;
    },
    addTaskComment: async (taskId, body) => {
      await record('addTaskComment', taskId, body);
      return taskId === 't-1' ? { ...COMMENT, body } : null;
    },
    listTaskHistory: async (taskId) => {
      await record('listTaskHistory', taskId);
      return taskId === 't-1' ? { items: [HISTORY_ENTRY] } : null;
    },
    deleteTaskAttachment: async (id) => {
      await record('deleteTaskAttachment', id);
      return id === ATTACHMENT.id;
    },
    listKnowledgeCategories: async () => {
      await record('listKnowledgeCategories');
      return { items: [KNOWLEDGE_CATEGORY] };
    },
    createKnowledgeCategory: async (c) => {
      await record('createKnowledgeCategory', c);
      return { ...KNOWLEDGE_CATEGORY, name: c.name, catalogCount: 0 };
    },
    updateKnowledgeCategory: async (id, patch) => {
      await record('updateKnowledgeCategory', id, patch);
      return id === K.category ? { ...KNOWLEDGE_CATEGORY, ...patch } : null;
    },
    deleteKnowledgeCategory: async (id) => {
      await record('deleteKnowledgeCategory', id);
      throw new McpInputError('The category still has catalogs');
    },
    listKnowledgeCatalogs: async (categoryId) => {
      await record('listKnowledgeCatalogs', categoryId);
      return { items: [KNOWLEDGE_CATALOG] };
    },
    createKnowledgeCatalog: async (c) => {
      await record('createKnowledgeCatalog', c);
      return c.categoryId === null || c.categoryId === K.category
        ? { ...KNOWLEDGE_CATALOG, name: c.name, categoryId: c.categoryId }
        : null;
    },
    updateKnowledgeCatalog: async (id, patch) => {
      await record('updateKnowledgeCatalog', id, patch);
      return id === K.catalog ? { ...KNOWLEDGE_CATALOG, ...patch } : null;
    },
    deleteKnowledgeCatalog: async (id) => {
      await record('deleteKnowledgeCatalog', id);
      return id === K.catalog;
    },
    listKnowledgeTags: async () => {
      await record('listKnowledgeTags');
      return { items: [{ id: K.tag, name: 'sql', topicCount: 1 }] };
    },
    createKnowledgeTag: async (name) => {
      await record('createKnowledgeTag', name);
      return { id: K.tag, name, topicCount: 0 };
    },
    updateKnowledgeTag: async (id, name) => {
      await record('updateKnowledgeTag', id, name);
      return id === K.tag ? { id, name, topicCount: 1 } : null;
    },
    deleteKnowledgeTag: async (id) => {
      await record('deleteKnowledgeTag', id);
      return id === K.tag;
    },
    listKnowledgeTopics: async (q) => {
      await record('listKnowledgeTopics', q);
      return {
        items: [KNOWLEDGE_TOPIC],
        nextOffset: q.offset === 0 ? 25 : null,
      };
    },
    getKnowledgeTopic: async (id) => {
      await record('getKnowledgeTopic', id);
      return id === K.topic
        ? { topic: KNOWLEDGE_TOPIC, reels: [KNOWLEDGE_REEL] }
        : null;
    },
    createKnowledgeTopic: async (t) => {
      await record('createKnowledgeTopic', t);
      return t.catalogId === K.catalog
        ? { ...KNOWLEDGE_TOPIC, title: t.title, studyDay: t.studyDay }
        : null;
    },
    updateKnowledgeTopic: async (id, patch) => {
      await record('updateKnowledgeTopic', id, patch);
      return id === K.topic ? { ...KNOWLEDGE_TOPIC, ...patch } : null;
    },
    deleteKnowledgeTopic: async (id) => {
      await record('deleteKnowledgeTopic', id);
      return id === K.topic;
    },
    createKnowledgeLesson: async (l) => {
      await record('createKnowledgeLesson', l);
      if (l.catalogId !== K.catalog) return null;
      if (l.title === 'Broken') throw new McpInputError('Invalid lesson');
      return {
        topic: {
          ...KNOWLEDGE_TOPIC,
          title: l.title,
          studyDay: l.studyDay,
          position: l.position ?? KNOWLEDGE_TOPIC.position,
          reelCount: l.reels.length,
        },
        reels: l.reels.map((body, position) => ({
          ...KNOWLEDGE_REEL,
          body,
          position,
        })),
      };
    },
    createKnowledgeReel: async (topicId, body) => {
      await record('createKnowledgeReel', topicId, body);
      return topicId === K.topic ? { ...KNOWLEDGE_REEL, body } : null;
    },
    updateKnowledgeReel: async (id, patch) => {
      await record('updateKnowledgeReel', id, patch);
      return id === K.reel ? { ...KNOWLEDGE_REEL, ...patch } : null;
    },
    deleteKnowledgeReel: async (id) => {
      await record('deleteKnowledgeReel', id);
      return id === K.reel;
    },
    setKnowledgeProgress: async (reelId, done) => {
      await record('setKnowledgeProgress', reelId, done);
      return reelId === K.reel ? { ...KNOWLEDGE_REEL, done } : null;
    },
  };
};

const setup = (
  options: { valid?: boolean; limit?: number; failNotice?: boolean } = {},
) => {
  const calls: Calls = [];
  const notices: string[] = [];
  let gatewaysOpened = 0;
  const deps = {
    gatewayFor: () => {
      gatewaysOpened += 1;
      return fakeGateway(
        calls,
        options.valid ?? true,
        notices,
        options.failNotice,
      );
    },
    tokenLimiter: createRateLimiter({
      limit: options.limit ?? 1000,
      windowMs: 60_000,
    }),
    failureLimiter: createRateLimiter({ limit: 3, windowMs: 60_000 }),
  };
  const post = (
    body: unknown,
    headers: Record<string, string> = {},
    raw?: string,
  ) =>
    handleMcpRequest(
      new Request(URL_, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${TOKEN}`,
          ...headers,
        },
        body: raw ?? JSON.stringify(body),
      }),
      deps,
    );
  const rpc = async (method: string, params?: unknown) => {
    const response = await post({ jsonrpc: '2.0', id: 1, method, params });
    return { response, json: (await response.json()) as RpcJson };
  };
  return { calls, notices, post, rpc, deps, opened: () => gatewaysOpened };
};

describe('mcp handshake', () => {
  it('answers the handshake with the negotiated version', async () => {
    const { rpc } = setup();

    const { response, json } = await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });

    expect(response.status).toBe(200);
    expect(json.result.protocolVersion).toBe('2025-06-18');
    expect(json.result.capabilities.tools).toBeDefined();
    expect(json.result.serverInfo.name).toBe('parka');
  });

  it('falls back to its latest version for an unknown one', async () => {
    const { rpc } = setup();

    const { json } = await rpc('initialize', { protocolVersion: '1999-01-01' });

    expect(json.result.protocolVersion).toBe('2025-11-25');
  });

  it('accepts a notification without a body in return', async () => {
    const { post } = setup();

    const response = await post({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });

    expect(response.status).toBe(202);
    expect(await response.text()).toBe('');
  });

  it('answers ping with an empty result', async () => {
    const { rpc } = setup();

    expect((await rpc('ping')).json.result).toEqual({});
  });
});

describe('mcp tools list', () => {
  it('tells agents the one upload path: a one-time URL, no Authorization', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list');

    const names = (json.result.tools as { name: string }[]).map((t) => t.name);
    const tool = (
      json.result.tools as { name: string; description: string }[]
    ).find((t) => t.name === 'request_attachment_upload');
    expect(tool?.description).toContain('curl');
    expect(tool?.description).toContain('without any Authorization header');
    expect(names).not.toContain('add_task_attachment');
  });

  it('lists the tools with schemas and honest annotations', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list');
    const tools = json.result.tools as {
      name: string;
      inputSchema: { type: string };
      outputSchema: { type: string };
      annotations: { readOnlyHint: boolean; idempotentHint: boolean };
    }[];

    expect(tools.map((t) => t.name).sort()).toEqual([
      'add_task_comment',
      'create_category',
      'create_knowledge_catalog',
      'create_knowledge_category',
      'create_knowledge_lesson',
      'create_knowledge_reel',
      'create_knowledge_tag',
      'create_knowledge_topic',
      'create_priority',
      'create_task',
      'delete_category',
      'delete_knowledge_catalog',
      'delete_knowledge_category',
      'delete_knowledge_reel',
      'delete_knowledge_tag',
      'delete_knowledge_topic',
      'delete_task',
      'delete_task_attachment',
      'get_course_authoring_guide',
      'get_expense',
      'get_knowledge_topic',
      'get_lesson_from_source_guide',
      'get_task',
      'get_task_history',
      'list_categories',
      'list_expenses',
      'list_knowledge_catalogs',
      'list_knowledge_categories',
      'list_knowledge_tags',
      'list_knowledge_topics',
      'list_priorities',
      'list_statuses',
      'list_task_attachments',
      'list_task_comments',
      'list_tasks',
      'request_attachment_upload',
      'set_knowledge_progress',
      'set_task_status',
      'update_category',
      'update_knowledge_catalog',
      'update_knowledge_category',
      'update_knowledge_reel',
      'update_knowledge_tag',
      'update_knowledge_topic',
      'update_task',
    ]);
    expect(tools.every((t) => t.inputSchema.type === 'object')).toBe(true);
    expect(tools.every((t) => t.outputSchema.type === 'object')).toBe(true);
  });

  it('marks only the deleting tools as destructive', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list');
    const tools = json.result.tools as {
      name: string;
      annotations: { destructiveHint: boolean };
    }[];

    expect(
      tools
        .filter((t) => t.annotations.destructiveHint)
        .map((t) => t.name)
        .sort(),
    ).toEqual([
      'delete_category',
      'delete_knowledge_catalog',
      'delete_knowledge_category',
      'delete_knowledge_reel',
      'delete_knowledge_tag',
      'delete_knowledge_topic',
      'delete_task',
      'delete_task_attachment',
    ]);
  });
});

describe('mcp reading', () => {
  it('returns a page of tasks with a cursor for the next one', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { status: 'open', limit: 25 },
    });

    expect(json.result.isError).toBeUndefined();
    expect(json.result.structuredContent.items).toHaveLength(1);
    expect(json.result.structuredContent.nextCursor).toEqual(
      expect.any(String),
    );
    expect(JSON.parse(json.result.content[0].text).items[0].id).toBe('t-1');
  });

  it('shows the task key in a listed task', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: {},
    });

    expect(json.result.structuredContent.items[0]).toMatchObject({
      key: 'QXT-7',
    });
  });

  it('continues from the cursor it handed out', async () => {
    const { rpc, calls } = setup();
    const first = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: {},
    });

    await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { cursor: first.json.result.structuredContent.nextCursor },
    });

    expect(calls[1]!.args[0]).toMatchObject({ offset: 25 });
  });

  it('rejects a cursor it did not issue as a tool error', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { cursor: 'not-a-cursor' },
    });

    expect(json.result.isError).toBe(true);
  });

  it('rejects a cursor that points absurdly far', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { cursor: btoa('parka:99999999999') },
    });

    expect(json.result.isError).toBe(true);
  });

  it('reports invalid arguments as a tool error, not a crash', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { from: 'yesterday', unexpected: true },
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toMatch(/Invalid arguments/);
  });

  it('says so when a task does not exist', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'get_task',
      arguments: { id: 'missing' },
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toMatch(/not found/);
  });

  it('answers an unknown tool with a protocol error', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', { name: 'delete_everything' });

    expect(json.error.code).toBe(-32602);
  });
});

describe('mcp status change', () => {
  it('marks a task done', async () => {
    const { rpc, calls } = setup();

    const { json } = await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'done' },
    });

    expect(json.result.structuredContent.status).toBe('done');
    expect(calls).toEqual([{ name: 'setTaskStatus', args: ['t-1', 'done'] }]);
  });

  it('marks a task in progress', async () => {
    const { rpc, calls } = setup();

    const { json } = await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'in_progress' },
    });

    expect(json.result.structuredContent.status).toBe('in_progress');
    expect(calls).toEqual([
      { name: 'setTaskStatus', args: ['t-1', 'in_progress'] },
    ]);
  });

  it('lists the workflow with the steps the user configured', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'list_statuses',
      arguments: {},
    });

    expect(
      (json.result.structuredContent.items as { id: string }[]).map(
        (s) => s.id,
      ),
    ).toEqual(['open', 'tstatus-review', 'done']);
  });

  it('moves a task to a custom status by its name', async () => {
    const { rpc, calls } = setup();

    await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'Review' },
    });

    expect(calls).toEqual([{ name: 'setTaskStatus', args: ['t-1', 'Review'] }]);
  });

  it('lists only tasks in progress', async () => {
    const { rpc, calls } = setup();

    await rpc('tools/call', {
      name: 'list_tasks',
      arguments: { status: 'in_progress' },
    });

    expect(calls[0]?.args).toMatchObject([{ status: 'in_progress' }]);
  });

  it('refuses any field besides the status', async () => {
    const { rpc, calls } = setup();

    const { json } = await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'done', title: 'Hacked' },
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('refuses an empty status', async () => {
    const { rpc, calls } = setup();

    const { json } = await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: '  ' },
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });
});

describe('mcp task management', () => {
  const call = (
    rpc: ReturnType<typeof setup>['rpc'],
    name: string,
    args: unknown,
  ) => rpc('tools/call', { name, arguments: args });

  it('filters the list by category', async () => {
    const { rpc, calls } = setup();

    await call(rpc, 'list_tasks', { category: 'Automatyzacja' });

    expect(calls[0]?.args).toMatchObject([{ category: 'Automatyzacja' }]);
  });

  it('creates a backlog task when no day is given', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_task', {
      title: 'Write docs',
      category: 'work',
      priority: 'high',
    });

    expect(json.result.isError).toBeUndefined();
    expect(calls[0]?.args).toMatchObject([
      { title: 'Write docs', day: null, at: null, description: null },
    ]);
  });

  it('moves a backlog task to a day and changes its status', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'update_task', {
      id: 't-1',
      day: '2026-10-27',
      status: 'in_progress',
    });

    expect(json.result.structuredContent.status).toBe('in_progress');
    expect(calls[0]?.args).toEqual([
      't-1',
      { day: '2026-10-27', status: 'in_progress' },
    ]);
  });

  it('sends a task to the backlog with a null day', async () => {
    const { rpc, calls } = setup();

    await call(rpc, 'update_task', { id: 't-1', day: null });

    expect(calls[0]?.args).toEqual(['t-1', { day: null }]);
  });

  it('sets the backlog flag explicitly on a topic', async () => {
    const { rpc, calls } = setup();

    await call(rpc, 'update_knowledge_topic', {
      id: K.topic,
      inBacklog: true,
    });

    expect(calls).toEqual([
      { name: 'updateKnowledgeTopic', args: [K.topic, { inBacklog: true }] },
    ]);
  });

  it('creates a topic with a day that waits in the backlog', async () => {
    const { rpc, calls } = setup();

    await call(rpc, 'create_knowledge_topic', {
      catalogId: K.catalog,
      title: 'Later',
      studyDay: '2026-12-30',
      inBacklog: true,
    });

    expect(calls[0]?.args[0]).toMatchObject({
      studyDay: '2026-12-30',
      inBacklog: true,
    });
  });

  it('refuses an update that changes nothing', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'update_task', { id: 't-1' });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('refuses an invalid hour', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'update_task', { id: 't-1', at: '25:00' });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('deletes a task only when confirmed', async () => {
    const { rpc, calls } = setup();

    const refused = await call(rpc, 'delete_task', { id: 't-1' });
    const done = await call(rpc, 'delete_task', { id: 't-1', confirm: true });

    expect(refused.json.result.isError).toBe(true);
    expect(done.json.result.structuredContent).toEqual({
      id: 't-1',
      deleted: true,
    });
    expect(calls).toEqual([{ name: 'deleteTask', args: ['t-1'] }]);
  });

  it('says so when deleting a task that does not exist', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'delete_task', {
      id: 'missing',
      confirm: true,
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toMatch(/not found/);
  });

  it('lists the attachments of a task', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'list_task_attachments', {
      taskId: 't-1',
    });

    expect(json.result.structuredContent).toEqual({ items: [ATTACHMENT] });
  });

  it('hands out a one-time upload URL bound to the task, name and type', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'request_attachment_upload', {
      taskId: 't-1',
      name: 'demo.mp4',
      mimeType: 'video/mp4',
    });

    expect(json.result.structuredContent).toEqual({
      uploadUrl: `https://parka.test/api/mcp/uploads/?ticket=${TICKET}`,
      contentType: 'video/mp4',
      expiresAt: '2026-11-13T10:05:00.000Z',
    });
    expect(calls).toEqual([
      {
        name: 'requestAttachmentUpload',
        args: ['t-1', 'demo.mp4', 'video/mp4'],
      },
    ]);
  });

  it('refuses an upload URL for a type that is not allowed', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'request_attachment_upload', {
      taskId: 't-1',
      name: 'virus.exe',
      mimeType: 'application/x-msdownload',
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('refuses a name that is too long', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'request_attachment_upload', {
      taskId: 't-1',
      name: 'a'.repeat(201),
      mimeType: 'text/plain',
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('says so when asking for an upload URL on a task that does not exist', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'request_attachment_upload', {
      taskId: 'missing',
      name: 'a.txt',
      mimeType: 'text/plain',
    });

    expect(json.result.content[0].text).toMatch(/not found/);
  });

  it('no longer takes files as base64', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/call', {
      name: 'add_task_attachment',
      arguments: {},
    });

    expect(json.error.code).toBe(-32602);
  });

  it('lists task comments with the bot name, never a token', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'list_task_comments', { taskId: 't-1' });

    expect(json.result.structuredContent).toEqual({ items: [COMMENT] });
    expect(JSON.stringify(json)).not.toContain(TOKEN);
  });

  it('reads the history of a task, signed by who did it, never a token', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'get_task_history', { taskId: 't-1' });

    expect(json.result.structuredContent).toEqual({ items: [HISTORY_ENTRY] });
    expect(JSON.stringify(json)).not.toContain(TOKEN);
    expect(calls).toEqual([{ name: 'listTaskHistory', args: ['t-1'] }]);
  });

  it('says so when the history of a missing task is asked', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_task_history', { taskId: 'missing' });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toMatch(/not found/);
  });

  it('offers no way to write the history', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list');
    const names = (json.result.tools as { name: string }[]).map((t) => t.name);

    expect(names.filter((n) => /history/.test(n))).toEqual([
      'get_task_history',
    ]);
  });

  it('adds a comment to a task', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: '  Checked  ',
    });

    expect(json.result.structuredContent).toMatchObject({
      author: 'bot',
      botName: 'Claude Desktop',
      botRef: '0b9a4a52',
    });
    expect(calls).toEqual([
      { name: 'addTaskComment', args: ['t-1', 'Checked'] },
    ]);
  });

  it('refuses an empty or oversized comment and a missing task', async () => {
    const { rpc, calls } = setup();

    const empty = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: '   ',
    });
    const long = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: 'x'.repeat(3001),
    });
    const missing = await call(rpc, 'add_task_comment', {
      taskId: 'missing',
      body: 'hi',
    });

    expect(empty.json.result.isError).toBe(true);
    expect(long.json.result.isError).toBe(true);
    expect(missing.json.result.content[0].text).toMatch(/not found/);
    expect(calls).toEqual([
      { name: 'addTaskComment', args: ['missing', 'hi'] },
    ]);
  });

  it('accepts a comment of exactly 3000 characters', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: 'x'.repeat(3000),
    });

    expect(json.result.isError).toBeUndefined();
    expect(calls).toEqual([
      { name: 'addTaskComment', args: ['t-1', 'x'.repeat(3000)] },
    ]);
  });

  it('refuses a comment without a task or with fields it does not know', async () => {
    const { rpc, calls } = setup();

    const noTask = await call(rpc, 'add_task_comment', { body: 'hi' });
    const noBody = await call(rpc, 'add_task_comment', { taskId: 't-1' });
    const forged = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: 'hi',
      botName: 'Forged',
    });

    expect(noTask.json.result.isError).toBe(true);
    expect(noBody.json.result.isError).toBe(true);
    expect(forged.json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('says so when listing comments of a task that does not exist', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'list_task_comments', {
      taskId: 'missing',
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toMatch(/not found/);
  });

  it.each([
    ['list_task_comments', { taskId: 't-1' }],
    ['add_task_comment', { taskId: 't-1', body: 'hi' }],
  ])('refuses %s for a token the database rejects', async (name, args) => {
    const { rpc, calls } = setup({ valid: false });

    const { response } = await rpc('tools/call', { name, arguments: args });

    expect(response.status).toBe(401);
    expect(calls).toEqual([]);
  });

  it('keeps the comment author readable without exposing a token', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'add_task_comment', {
      taskId: 't-1',
      body: 'hi',
    });

    expect(json.result.content[0].text).toContain('Claude Desktop');
    expect(JSON.stringify(json)).not.toContain(TOKEN);
  });

  it('deletes an attachment only when confirmed', async () => {
    const { rpc, calls } = setup();

    const refused = await call(rpc, 'delete_task_attachment', {
      id: ATTACHMENT.id,
    });
    const done = await call(rpc, 'delete_task_attachment', {
      id: ATTACHMENT.id,
      confirm: true,
    });

    expect(refused.json.result.isError).toBe(true);
    expect(done.json.result.structuredContent).toEqual({
      id: ATTACHMENT.id,
      deleted: true,
    });
    expect(calls).toEqual([
      { name: 'deleteTaskAttachment', args: [ATTACHMENT.id] },
    ]);
  });

  it('reports a refused category deletion as a readable tool error', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'delete_category', {
      id: 'c-1',
      confirm: true,
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toBe('category is in use');
  });

  it('refuses an unknown category icon', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_category', {
      name: 'Auto',
      icon: 'nope',
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });
});

describe('mcp knowledge', () => {
  const call = (
    rpc: ReturnType<typeof setup>['rpc'],
    name: string,
    args: unknown,
  ) => rpc('tools/call', { name, arguments: args });

  it('lists categories, catalogs and tags', async () => {
    const { rpc } = setup();

    const categories = await call(rpc, 'list_knowledge_categories', {});
    const catalogs = await call(rpc, 'list_knowledge_catalogs', {
      categoryId: K.category,
    });
    const tags = await call(rpc, 'list_knowledge_tags', {});

    expect(categories.json.result.structuredContent.items).toEqual([
      KNOWLEDGE_CATEGORY,
    ]);
    expect(catalogs.json.result.structuredContent.items).toEqual([
      KNOWLEDGE_CATALOG,
    ]);
    expect(tags.json.result.structuredContent.items).toHaveLength(1);
  });

  it('pages topics filtered by catalog, tag, text and study days', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'list_knowledge_topics', {
      catalogId: K.catalog,
      tagId: K.tag,
      q: 'rls',
      from: '2026-11-01',
      to: '2026-11-30',
    });

    expect(json.result.structuredContent.items).toEqual([KNOWLEDGE_TOPIC]);
    expect(json.result.structuredContent.nextCursor).toEqual(
      expect.any(String),
    );
    expect(calls).toEqual([
      {
        name: 'listKnowledgeTopics',
        args: [
          {
            catalogId: K.catalog,
            tagId: K.tag,
            q: 'rls',
            from: '2026-11-01',
            to: '2026-11-30',
            scope: 'all',
            limit: 25,
            offset: 0,
          },
        ],
      },
    ]);
  });

  it('refuses a half study-day range and a malformed id', async () => {
    const { rpc, calls } = setup();

    const half = await call(rpc, 'list_knowledge_topics', {
      from: '2026-11-01',
    });
    const bad = await call(rpc, 'get_knowledge_topic', { id: 'not-a-uuid' });

    expect(half.json.result.isError).toBe(true);
    expect(bad.json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('returns a topic with its reels in order', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_knowledge_topic', { id: K.topic });

    expect(json.result.structuredContent).toEqual({
      topic: KNOWLEDGE_TOPIC,
      reels: [KNOWLEDGE_REEL],
    });
  });

  it('says so when a topic does not exist', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_knowledge_topic', {
      id: K.catalog,
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toContain('not found');
  });

  it('creates a backlog topic with tags when no study day is given', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_knowledge_topic', {
      catalogId: K.catalog,
      title: 'Realtime',
      tagIds: [K.tag],
    });

    expect(json.result.structuredContent).toMatchObject({
      title: 'Realtime',
      studyDay: null,
    });
    expect(calls[0]?.args[0]).toEqual({
      catalogId: K.catalog,
      title: 'Realtime',
      description: null,
      studyDay: null,
      tagIds: [K.tag],
    });
  });

  it('refuses a topic in a catalog that does not exist', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'create_knowledge_topic', {
      catalogId: K.category,
      title: 'Orphan',
    });

    expect(json.result.isError).toBe(true);
  });

  it('moves a topic to the backlog with a null study day', async () => {
    const { rpc, calls } = setup();

    await call(rpc, 'update_knowledge_topic', {
      id: K.topic,
      studyDay: null,
    });

    expect(calls).toEqual([
      { name: 'updateKnowledgeTopic', args: [K.topic, { studyDay: null }] },
    ]);
  });

  it('refuses an update that changes nothing', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'update_knowledge_category', {
      id: K.category,
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('adds a reel, edits it and marks it done', async () => {
    const { rpc } = setup();

    const created = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body: '# Policies',
    });
    const edited = await call(rpc, 'update_knowledge_reel', {
      id: K.reel,
      body: '# Policies v2',
    });
    const done = await call(rpc, 'set_knowledge_progress', {
      reelId: K.reel,
      done: true,
    });

    expect(created.json.result.structuredContent).toMatchObject({
      topicId: K.topic,
      done: false,
    });
    expect(edited.json.result.structuredContent).toMatchObject({
      body: '# Policies v2',
    });
    expect(done.json.result.structuredContent).toMatchObject({ done: true });
  });

  it('tells the model to read the guide and build lessons with the lesson tool', async () => {
    const { rpc } = setup();

    const { json } = await rpc('initialize', {
      protocolVersion: '2025-06-18',
    });

    const text = (json.result as unknown as { instructions: string })
      .instructions;
    expect(text).toContain('get_course_authoring_guide');
    expect(text).toContain('create_knowledge_lesson');
  });

  it('returns the guide with the Polish note for pl', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'pl-PL',
    });

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('Course authoring guide');
    expect(markdown).toContain('"Ty"');
    expect(markdown).toContain('Voice reference (do not copy)');
    expect(calls).toEqual([]);
  });

  it('teaches the quiz block and no longer a separate answers reel', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'en',
    });

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('## Quiz block');
    expect(markdown).toContain('type: single');
    expect(markdown).toContain('type: multiple');
    expect(markdown).toContain('type: text');
    expect(markdown).not.toContain('answers in a separate reel');
  });

  it('teaches the mermaid, slideshow and timeline blocks with their rules', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'en',
    });

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('## Mermaid block');
    expect(markdown).toContain('## Slideshow block');
    expect(markdown).toContain('## Timeline block');
    expect(markdown).toContain('`http` and `https`');
    expect(markdown).toContain('`---`');
  });

  it('names the new blocks in the descriptions of the reel tools', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list', {});

    const tools = (
      json.result as unknown as {
        tools: { name: string; description: string }[];
      }
    ).tools;
    for (const name of [
      'create_knowledge_lesson',
      'create_knowledge_reel',
      'update_knowledge_reel',
    ]) {
      const text = tools.find((t) => t.name === name)?.description ?? '';
      expect(text).toContain('mermaid');
      expect(text).toContain('slideshow');
      expect(text).toContain('timeline');
    }
  });

  it('creates a lesson whose reels hold mermaid, slideshow and timeline blocks', async () => {
    const { rpc } = setup();
    const mermaid = '```mermaid\nflowchart LR\n  A --> B\n```';
    const slideshow =
      '```slideshow\n## One\n---\n![Alt](https://example.com/a.png)\n```';
    const timeline = '~~~timeline\n2020\nStart\n---\n2021\nGrowth\n~~~';

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: [mermaid, slideshow, timeline],
    });

    const out = json.result.structuredContent as unknown as {
      reels: { body: string }[];
    };
    expect(json.result.isError).not.toBe(true);
    expect(out.reels.map((r) => r.body)).toEqual([
      mermaid,
      slideshow,
      timeline,
    ]);
  });

  it('accepts a reel with a diagram up to the 12000 character limit', async () => {
    const { rpc } = setup();
    const head = '```mermaid\nflowchart LR\n';
    const tail = '\n```';
    const body = head + 'x'.repeat(12000 - head.length - tail.length) + tail;

    const { json } = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body,
    });

    expect(body).toHaveLength(12000);
    expect(json.result.isError).not.toBe(true);
  });

  it.each<[string, Record<string, unknown>, string, number]>([
    [
      'create_task',
      { title: 'T', category: 'home', priority: 'high' },
      'description',
      7500,
    ],
    ['update_task', { id: 't-1' }, 'description', 7500],
    ['add_task_comment', { taskId: 't-1' }, 'body', 3000],
    ['create_knowledge_catalog', { name: 'C' }, 'description', 750],
    ['update_knowledge_catalog', { id: K.catalog }, 'description', 750],
    [
      'create_knowledge_topic',
      { catalogId: K.catalog, title: 'T' },
      'description',
      750,
    ],
    ['update_knowledge_topic', { id: K.topic }, 'description', 750],
    [
      'create_knowledge_lesson',
      { catalogId: K.catalog, title: 'L', reels: ['one'] },
      'description',
      750,
    ],
    ['create_knowledge_reel', { topicId: K.topic }, 'body', 12000],
    ['update_knowledge_reel', { id: K.reel }, 'body', 12000],
  ])(
    '%s takes the longest %s and refuses one character more',
    async (tool, args, field, max) => {
      const { rpc, calls } = setup();

      const atMax = await call(rpc, tool, {
        ...args,
        [field]: 'x'.repeat(max),
      });
      const accepted = calls.length;
      const over = await call(rpc, tool, {
        ...args,
        [field]: 'x'.repeat(max + 1),
      });

      expect(atMax.json.result.isError).not.toBe(true);
      expect(over.json.result.isError).toBe(true);
      expect(calls).toHaveLength(accepted);
    },
  );

  it('takes a lesson of 30 full reels in non-ASCII text', async () => {
    const { rpc } = setup();

    const { response, json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Długa lekcja',
      reels: Array.from({ length: 30 }, () => 'ą€'.repeat(6000)),
    });

    expect(response.status).toBe(200);
    expect(json.result.isError).not.toBe(true);
  });

  it('returns the guide in English by default', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      subject: 'Supabase RLS',
    });

    const { markdown, language } = json.result.structuredContent as unknown as {
      markdown: string;
      language: string;
    };
    expect(language).toBe('en');
    expect(markdown).toContain('casual "you"');
    expect(markdown).toContain('Supabase RLS');
  });

  it('gives a generic note for an unknown language', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'xx',
    });

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('Do not translate jokes literally');
  });

  it('returns the lesson-from-source guide without touching data', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'get_lesson_from_source_guide', {});

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('Lesson from source guide');
    expect(markdown).toContain('Teach universal concepts, not one app');
    expect(markdown).toContain('CHECK (before save)');
    expect(markdown).toContain('work file');
    expect(calls).toEqual([]);
  });

  it('refuses unknown arguments for the lesson-from-source guide', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_lesson_from_source_guide', {
      extra: 1,
    });

    expect(json.result.isError).toBe(true);
  });

  it('refuses a language that is not a BCP-47 code', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'not a code!',
    });

    expect(json.result.isError).toBe(true);
  });

  it('creates a lesson with its reels in the given order and a study day', async () => {
    const { rpc, calls, notices } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      studyDay: '2026-11-30',
      tags: ['sql', 'rls'],
      reels: ['one', 'two', 'three'],
    });

    const out = json.result.structuredContent as unknown as {
      topic: { studyDay: string; reelCount: number };
      reels: { body: string; position: number }[];
    };
    expect(out.topic).toMatchObject({ studyDay: '2026-11-30', reelCount: 3 });
    expect(out.reels.map((r) => [r.position, r.body])).toEqual([
      [0, 'one'],
      [1, 'two'],
      [2, 'three'],
    ]);
    expect(calls.map((c) => c.name)).toEqual(['createKnowledgeLesson']);
    expect(notices).toEqual(['knowledge']);
  });

  it('creates a lesson at the asked position in its catalog', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      position: 2,
      reels: ['one'],
    });

    expect(json.result.isError).not.toBe(true);
    expect(json.result.structuredContent).toMatchObject({
      topic: { position: 2 },
    });
    expect(calls.map((c) => c.name)).toEqual(['createKnowledgeLesson']);
  });

  it.each([-1, 1.5, 100001, '2', null])(
    'refuses a lesson at position %j',
    async (position) => {
      const { rpc, calls } = setup();

      const { json } = await call(rpc, 'create_knowledge_lesson', {
        catalogId: K.catalog,
        title: 'Lesson',
        position,
        reels: ['one'],
      });

      expect(json.result.isError).toBe(true);
      expect(calls).toEqual([]);
    },
  );

  it('refuses a lesson without a catalog', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      title: 'Lesson',
      reels: ['one'],
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('puts a lesson without a study day in the backlog', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: ['one'],
    });

    expect(json.result.structuredContent).toMatchObject({
      topic: { studyDay: null },
    });
  });

  it('refuses a lesson with an oversized reel and creates nothing', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: ['ok', 'x'.repeat(12001)],
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('refuses a lesson with too many reels and creates nothing', async () => {
    const { rpc, calls } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: Array.from({ length: 31 }, (_, i) => `reel ${i}`),
    });

    expect(json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('reports an unknown catalog for a lesson', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: 'c0a1c0a1-0000-4000-8000-00000000c999',
      title: 'Lesson',
      reels: ['one'],
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0]?.text).toContain('not found');
  });

  it('returns the refusal and announces nothing when the lesson fails', async () => {
    const { rpc, notices } = setup();

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Broken',
      reels: ['one'],
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0]?.text).toBe('Invalid lesson');
    expect(notices).toEqual([]);
  });

  it('refuses an empty or oversized reel body', async () => {
    const { rpc, calls } = setup();

    const empty = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body: '   ',
    });
    const huge = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body: 'x'.repeat(12001),
    });

    expect(empty.json.result.isError).toBe(true);
    expect(huge.json.result.isError).toBe(true);
    expect(calls).toEqual([]);
  });

  it('teaches the exam block with its three required lines', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_course_authoring_guide', {
      language: 'en',
    });

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('## Exam block');
    expect(markdown).toContain('`attempts:`');
    expect(markdown).toContain('`duration:`');
    expect(markdown).toContain('`question-time:`');
    expect(markdown).toContain('REQUIRED');
  });

  it('teaches the exam block in the lesson-from-source guide', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'get_lesson_from_source_guide', {});

    const { markdown } = json.result.structuredContent as unknown as {
      markdown: string;
    };
    expect(markdown).toContain('`exam`');
    expect(markdown).toContain('`question-time:`');
  });

  it('names the exam block in the descriptions of the reel tools', async () => {
    const { rpc } = setup();

    const { json } = await rpc('tools/list', {});

    const tools = (
      json.result as unknown as {
        tools: { name: string; description: string }[];
      }
    ).tools;
    for (const name of [
      'create_knowledge_lesson',
      'create_knowledge_reel',
      'update_knowledge_reel',
    ]) {
      const text = tools.find((t) => t.name === name)?.description ?? '';
      expect(text).toContain('exam');
    }
  });

  it('refuses an exam without its limits and says which line is missing', async () => {
    const { rpc, calls } = setup();
    const body =
      '```exam\nattempts: 2\nduration: 10\n---\ntype: text\nquestion: a?\nanswer: b\n```';

    const reel = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body,
    });
    const update = await call(rpc, 'update_knowledge_reel', {
      id: K.reel,
      body,
    });
    const lesson = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: [body],
    });

    for (const { json } of [reel, update, lesson]) {
      expect(json.result.isError).toBe(true);
      expect(JSON.stringify(json.result)).toContain('question-time:');
    }
    expect(calls).toEqual([]);
  });

  it('accepts a valid exam in a lesson', async () => {
    const { rpc } = setup();
    const exam =
      '```exam\nattempts: 2\nduration: 10\nquestion-time: 30\n---\ntype: text\nquestion: a?\nanswer: b\n```';

    const { json } = await call(rpc, 'create_knowledge_lesson', {
      catalogId: K.catalog,
      title: 'Lesson',
      reels: [exam],
    });

    expect(json.result.isError).not.toBe(true);
  });

  it.each([
    [
      'quiz',
      '```quiz\ntype: single\nquestion: q?\n- [ ] a\n- [ ] b\n```',
      'Quiz block 1: question 1 needs a correct option',
    ],
    [
      'diagram',
      '```mermaid\nflowchart LR\n A[--> \n```',
      'Mermaid block 1: Error at line 2',
    ],
  ])(
    'refuses a broken %s on every save and names the block and reason',
    async (_name, body, reason) => {
      const { rpc, calls } = setup();

      const reel = await call(rpc, 'create_knowledge_reel', {
        topicId: K.topic,
        body,
      });
      const update = await call(rpc, 'update_knowledge_reel', {
        id: K.reel,
        body,
      });
      const lesson = await call(rpc, 'create_knowledge_lesson', {
        catalogId: K.catalog,
        title: 'Lesson',
        reels: ['fine', body],
      });

      for (const { json } of [reel, update, lesson]) {
        expect(json.result.isError).toBe(true);
        expect(JSON.stringify(json.result)).toContain(reason);
      }
      expect(calls).toEqual([]);
    },
  );

  it('accepts a valid quiz and diagram', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'create_knowledge_reel', {
      topicId: K.topic,
      body: '```quiz\ntype: text\nquestion: a?\nanswer: b\n```\n```mermaid\nflowchart LR\n A-->B\n```',
    });

    expect(json.result.isError).not.toBe(true);
  });

  it('deletes a knowledge item only when confirmed', async () => {
    const { rpc, calls } = setup();

    const refused = await call(rpc, 'delete_knowledge_topic', {
      id: K.topic,
    });
    const done = await call(rpc, 'delete_knowledge_topic', {
      id: K.topic,
      confirm: true,
    });
    const missing = await call(rpc, 'delete_knowledge_reel', {
      id: K.topic,
      confirm: true,
    });

    expect(refused.json.result.isError).toBe(true);
    expect(done.json.result.structuredContent).toEqual({
      id: K.topic,
      deleted: true,
    });
    expect(missing.json.result.isError).toBe(true);
    expect(calls.map((c) => c.name)).toEqual([
      'deleteKnowledgeTopic',
      'deleteKnowledgeReel',
    ]);
  });

  it('reports a category that is still in use as a readable tool error', async () => {
    const { rpc } = setup();

    const { json } = await call(rpc, 'delete_knowledge_category', {
      id: K.category,
      confirm: true,
    });

    expect(json.result.isError).toBe(true);
    expect(json.result.content[0].text).toBe('The category still has catalogs');
  });

  it('announces a knowledge change after a write, not a time one', async () => {
    const { rpc, notices } = setup();

    await call(rpc, 'set_knowledge_progress', { reelId: K.reel, done: true });
    await call(rpc, 'list_knowledge_topics', {});

    expect(notices).toEqual(['knowledge']);
  });
});

describe('mcp access control', () => {
  it('rejects a request without a token', async () => {
    const { post } = setup();

    const response = await post(
      { jsonrpc: '2.0', id: 1, method: 'ping' },
      {
        Authorization: '',
      },
    );

    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toMatch(/^Bearer/);
  });

  it.each([
    ['a foreign origin', { Origin: 'https://evil.example' }, 403],
    ['a missing token', { Authorization: '' }, 401],
    ['a wrong content type', { 'Content-Type': 'text/plain' }, 415],
  ])(
    'reads the whole request before refusing %s',
    async (_, headers, status) => {
      const { deps } = setup();
      const request = new Request(URL_, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${TOKEN}`,
          ...headers,
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
      });

      const response = await handleMcpRequest(request, deps);

      expect(response.status).toBe(status);
      expect(request.bodyUsed).toBe(true);
    },
  );

  it('rejects a token the database does not accept', async () => {
    const { rpc } = setup({ valid: false });

    const { response } = await rpc('tools/call', {
      name: 'list_tasks',
      arguments: {},
    });

    expect(response.status).toBe(401);
  });

  it('rejects an unknown token on handshake too', async () => {
    const { rpc } = setup({ valid: false });

    expect(
      (await rpc('initialize', { protocolVersion: '2025-06-18' })).response
        .status,
    ).toBe(401);
    expect((await rpc('tools/list')).response.status).toBe(401);
  });

  it('slows down a client that keeps sending bad tokens', async () => {
    const { rpc } = setup({ valid: false });

    const statuses: number[] = [];
    for (let i = 0; i < 5; i++)
      statuses.push((await rpc('ping')).response.status);

    expect(statuses).toEqual([401, 401, 401, 429, 429]);
  });

  it('stops querying the database for a client that keeps failing', async () => {
    const { rpc, opened } = setup({ valid: false });

    for (let i = 0; i < 6; i++) await rpc('ping');

    expect(opened()).toBe(3);
  });

  it('cannot dodge the failure limit by forging X-Forwarded-For', async () => {
    const { post } = setup({ valid: false });

    const statuses: number[] = [];
    for (let i = 0; i < 5; i++)
      statuses.push(
        (
          await post(
            { jsonrpc: '2.0', id: 1, method: 'ping' },
            { 'X-Forwarded-For': `10.0.0.${i}` },
          )
        ).status,
      );

    expect(statuses).toEqual([401, 401, 401, 429, 429]);
  });

  it('limits the request rate per token', async () => {
    const { rpc } = setup({ limit: 2 });

    const statuses: number[] = [];
    for (let i = 0; i < 3; i++)
      statuses.push((await rpc('ping')).response.status);

    expect(statuses).toEqual([200, 200, 429]);
  });

  it('refuses a foreign browser origin', async () => {
    const { post } = setup();

    const response = await post(
      { jsonrpc: '2.0', id: 1, method: 'ping' },
      { Origin: 'https://evil.example' },
    );

    expect(response.status).toBe(403);
  });

  it('allows requests that carry no origin, like native clients', async () => {
    const { post } = setup();

    const response = await post({ jsonrpc: '2.0', id: 1, method: 'ping' });

    expect(response.status).toBe(200);
  });

  it('refuses GET since it opens no event stream', async () => {
    const { deps } = setup();

    const response = await handleMcpRequest(new Request(URL_), deps);

    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
  });

  it('rejects malformed JSON and batches', async () => {
    const { post } = setup();

    expect((await post(null, {}, '{nope')).status).toBe(400);
    expect(
      (await post([{ jsonrpc: '2.0', id: 1, method: 'ping' }])).status,
    ).toBe(400);
  });

  it('rejects an oversized body', async () => {
    const { post } = setup();

    const response = await post(null, {}, 'x'.repeat(29 * 1024 * 1024));

    expect(response.status).toBe(413);
  });

  it('rejects an oversized body that declares no length', async () => {
    const { deps } = setup();
    const chunk = new TextEncoder().encode('x'.repeat(15 * 1024 * 1024));
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });

    const response = await handleMcpRequest(
      new Request(URL_, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${TOKEN}`,
        },
        body,
        duplex: 'half',
      } as RequestInit),
      deps,
    );

    expect(response.status).toBe(413);
  });

  it('never echoes the token back', async () => {
    const { json } = await setup({ valid: false }).rpc('ping');

    expect(JSON.stringify(json)).not.toContain(TOKEN);
  });
});

describe('rate limiter under a flood of distinct keys', () => {
  it('stays correct for recent keys', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });

    for (let i = 0; i < 5_000; i++) limiter.hit(`flood-${i}`);

    expect(limiter.hit('latest').allowed).toBe(true);
    expect(limiter.hit('latest').allowed).toBe(false);
  });
});

describe('mcp token issuing', () => {
  it('issues a long random secret and a matching hash', async () => {
    const a = await issueMcpToken(null, new Date('2026-10-24T00:00:00Z'));
    const b = await issueMcpToken(null, new Date('2026-10-24T00:00:00Z'));

    expect(a.token).toMatch(/^parka_mcp_[A-Za-z0-9_-]{43}$/);
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.token);
  });

  it('sets the expiry from the chosen lifetime', async () => {
    const issued = await issueMcpToken(7, new Date('2026-10-24T00:00:00Z'));

    expect(issued.expiresAt).toBe('2026-10-31T00:00:00.000Z');
    expect((await issueMcpToken(null, new Date())).expiresAt).toBeNull();
  });
});

describe('mcp live refresh', () => {
  it('announces a time change after a write tool', async () => {
    const { rpc, notices } = setup();

    await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'done' },
    });

    expect(notices).toEqual(['time']);
  });

  it('stays silent after a read tool', async () => {
    const { rpc, notices } = setup();

    await rpc('tools/call', { name: 'list_tasks', arguments: {} });

    expect(notices).toEqual([]);
  });

  it('keeps the write result when the announcement fails', async () => {
    const { rpc } = setup({ failNotice: true });

    const { json } = await rpc('tools/call', {
      name: 'set_task_status',
      arguments: { id: 't-1', status: 'done' },
    });

    expect(json.result.structuredContent.status).toBe('done');
  });
});

describe('mcp one-time attachment upload', () => {
  type Spent = { target: UploadTarget; expiresAt: number; used: boolean };

  /** Models the database: a ticket works once, until it expires. */
  const uploads = (options: { stored?: () => Promise<never> } = {}) => {
    const tickets = new Map<string, Spent>();
    const stored: { name: string; size: number }[] = [];
    const clock = { now: 0 };
    const issue = (
      target: Partial<UploadTarget> = {},
      ticket = TICKET,
      ttl = 5 * 60_000,
    ) =>
      tickets.set(ticket, {
        target: {
          userId: 'u-1',
          taskId: 't-1',
          name: 'demo.mp4',
          mime: 'video/mp4',
          ...target,
        },
        expiresAt: clock.now + ttl,
        used: false,
      });
    const deps = {
      failureLimiter: createRateLimiter({ limit: 3, windowMs: 60_000 }),
      uploadGatewayFor: (ticket: string): UploadGateway => ({
        claim: async () => {
          const found = tickets.get(ticket);
          if (!found || found.used || found.expiresAt <= clock.now) return null;
          found.used = true;
          return found.target;
        },
        store: async (target, bytes) => {
          if (options.stored) return options.stored();
          stored.push({ name: target.name, size: bytes.byteLength });
          return {
            id: ATTACHMENT.id,
            name: target.name,
            mime: target.mime,
            size: bytes.byteLength,
            originalSize: bytes.byteLength,
          };
        },
      }),
    };
    return { deps, issue, stored, clock };
  };

  const upload = (
    deps: ReturnType<typeof uploads>['deps'],
    {
      ticket = TICKET,
      type = 'video/mp4',
      size = 3 * 1024 * 1024,
      headers = {},
      method = 'POST',
    }: {
      ticket?: string;
      type?: string;
      size?: number;
      headers?: Record<string, string>;
      method?: string;
    } = {},
  ) =>
    handleMcpUpload(
      new Request(`https://parka.test/api/mcp/uploads/?ticket=${ticket}`, {
        method,
        headers: { 'Content-Type': type, ...headers },
        body: method === 'POST' ? new Uint8Array(size) : undefined,
      }),
      deps,
    );

  it('stores a 3 MB video sent to the URL without any Authorization', async () => {
    const { deps, issue, stored } = uploads();
    issue();

    const response = await upload(deps);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      name: 'demo.mp4',
      mime: 'video/mp4',
      originalSize: 3 * 1024 * 1024,
    });
    expect(stored).toEqual([{ name: 'demo.mp4', size: 3 * 1024 * 1024 }]);
  });

  it('refuses a URL used a second time', async () => {
    const { deps, issue, stored } = uploads();
    issue();
    await upload(deps);

    const again = await upload(deps);

    expect(again.status).toBe(401);
    expect(stored).toHaveLength(1);
  });

  it('refuses an expired URL', async () => {
    const { deps, issue, clock, stored } = uploads();
    issue();
    clock.now += 5 * 60_000 + 1;

    const response = await upload(deps);

    expect(response.status).toBe(401);
    expect(stored).toEqual([]);
  });

  it('refuses a ticket that was never issued or is malformed', async () => {
    const { deps, stored } = uploads();

    const unknown = await upload(deps, {
      ticket: `parka_up_${'b2'.repeat(32)}`,
    });
    const malformed = await upload(deps, { ticket: 'nope' });

    expect(unknown.status).toBe(401);
    expect(malformed.status).toBe(401);
    expect(stored).toEqual([]);
  });

  it('refuses another type than the URL was issued for and spends it', async () => {
    const { deps, issue, stored } = uploads();
    issue();

    const wrong = await upload(deps, { type: 'application/zip' });
    const retry = await upload(deps);

    expect(wrong.status).toBe(415);
    expect(retry.status).toBe(401);
    expect(stored).toEqual([]);
  });

  it('refuses a type that is not allowed even when the URL says so', async () => {
    const { deps, issue, stored } = uploads();
    issue({ name: 'a.zip', mime: 'application/zip' });

    const response = await upload(deps, { type: 'application/zip' });

    expect(response.status).toBe(400);
    expect(stored).toEqual([]);
  });

  it('refuses a video over 20 MB, declared or streamed', async () => {
    const { deps, issue, stored } = uploads();
    issue();
    issue({}, `parka_up_${'c3'.repeat(32)}`);

    const declared = await upload(deps, {
      headers: { 'Content-Length': String(20 * 1024 * 1024 + 1) },
      size: 1,
    });
    const streamed = await upload(deps, {
      ticket: `parka_up_${'c3'.repeat(32)}`,
      size: 20 * 1024 * 1024 + 1,
    });

    expect(declared.status).toBe(413);
    expect(streamed.status).toBe(413);
    expect(stored).toEqual([]);
  });

  it('refuses a document over 5 MB and an empty file', async () => {
    const { deps, issue, stored } = uploads();
    issue({ name: 'a.pdf', mime: 'application/pdf' });
    issue({ name: 'b.txt', mime: 'text/plain' }, `parka_up_${'d4'.repeat(32)}`);

    const big = await upload(deps, {
      type: 'application/pdf',
      size: 5 * 1024 * 1024 + 1,
    });
    const empty = await upload(deps, {
      ticket: `parka_up_${'d4'.repeat(32)}`,
      type: 'text/plain',
      size: 0,
    });

    expect(big.status).toBe(400);
    expect(empty.status).toBe(400);
    expect(stored).toEqual([]);
  });

  it('only takes POST', async () => {
    const { deps, issue } = uploads();
    issue();

    const response = await upload(deps, { method: 'GET' });

    expect(response.status).toBe(405);
  });

  it('stops a client that keeps guessing tickets', async () => {
    const { deps } = uploads();

    const statuses: number[] = [];
    for (let i = 0; i < 5; i++)
      statuses.push((await upload(deps, { ticket: 'nope' })).status);

    expect(statuses).toEqual([401, 401, 401, 429, 429]);
  });

  it('never leaks the ticket in errors or logs', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = uploads({
      stored: async () => {
        throw new Error('storage exploded');
      },
    });
    broken.issue();
    const used = uploads();
    used.issue();
    await upload(used.deps);

    const responses = [
      await upload(broken.deps),
      await upload(used.deps),
      await upload(used.deps, { ticket: 'nope' }),
    ];
    const seen = [
      ...(await Promise.all(responses.map((r) => r.text()))),
      ...log.mock.calls.map((c) => JSON.stringify(c)),
    ].join('\n');
    log.mockRestore();

    expect(responses[0]!.status).toBe(500);
    expect(seen).not.toContain(TICKET);
    expect(seen).not.toContain(TOKEN);
  });
});
