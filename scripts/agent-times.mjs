// Times each agent of a session per work category, from its transcript.
// One tool call is one category: a command doing several things counts as the
// first of commit, evidence, waiting, setup, testing, implementation.
// Output holds only times, categories, tool names, model names and token counts.
// Tool inputs are read to pick a category and are never printed.
// Usage: node scripts/agent-times.mjs [--json] [--out=<file>] [path...]
// path: session directory, subagents directory or one .jsonl transcript.
// No path: subagents of the running session, else of the latest one.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

const CATEGORIES = [
  'setup',
  'analysis',
  'implementation',
  'testing',
  'evidence',
  'commit',
  'task-admin',
  'waiting',
  'report',
];
const BY_TOOL = {
  Read: 'analysis',
  Grep: 'analysis',
  Glob: 'analysis',
  LSP: 'analysis',
  WebFetch: 'analysis',
  WebSearch: 'analysis',
  Agent: 'analysis',
  Skill: 'setup',
  ToolSearch: 'setup',
  Monitor: 'waiting',
  TaskOutput: 'waiting',
  TaskStop: 'testing',
  SendMessage: 'report',
  SubagentHandback: 'report',
  mcp__parka__request_attachment_upload: 'evidence',
  mcp__parka__list_task_attachments: 'evidence',
};
const EDIT_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit']);
const PROOF = /\.evidences|evidence\.mjs|screenshot|curl [^\n]*--data-binary/i;
// first match wins
const BY_COMMAND = [
  ['commit', /\bgit\b[^;&|\n]*\s(commit|push)\b/],
  ['evidence', PROOF],
  ['waiting', /\b(until|while)\b[^\n]*\bsleep\b|^\s*sleep\b/],
  ['setup', /\bpnpm (worktree:setup|install|i|db:start)\b|playwright install/],
  // a check counts when run, not when only named, e.g. in a search
  [
    'testing',
    /\b(pnpm|turbo|npm run)\b[^;&|\n]*\s(test(:[\w-]+)?|lint|check-types|build|ci:[\w-]+|nitpick:check|format:check|vitest|playwright|oxlint|tsc)(?![\w./-])|(^|[;&|(")]|\bnpx( --no-install)?)\s*(vitest|playwright test|oxlint|tsc)\b/m,
  ],
  [
    'implementation',
    /(^|[;&|]\s*)(cat|tee)\b[^\n]*>|\bsed\s+-i|\bgit (mv|rm|apply)\b|prettier[^\n]*--write|nitpick:sync|writeFileSync|write_text|\.write\(/m,
  ],
];
const TOOL_NAME = /^[\w.:-]{1,100}$/;
const TOKENS = {
  input: 'input_tokens',
  output: 'output_tokens',
  cacheWrite: 'cache_creation_input_tokens',
  cacheRead: 'cache_read_input_tokens',
};

// heredoc text is file content, not commands; only an interpreter runs it
const shellOnly = (command) =>
  command.replace(
    /^(.*<<-?\s*(["']?)(\w+)\2.*)\n([\s\S]*?)\n\s*\3$/gm,
    (_, head, quote, mark, body) =>
      /\b(node|python3?)\b/.test(head) &&
      /writeFileSync|write_text|\.write\(/.test(body)
        ? `${head}\n.write(`
        : head,
  );

const categoryOf = ({ name, input }) => {
  if (name === 'Bash') {
    const command = shellOnly(String(input?.command ?? ''));
    return (
      BY_COMMAND.find(([, pattern]) => pattern.test(command))?.[0] ?? 'analysis'
    );
  }
  if (EDIT_TOOLS.has(name)) {
    return PROOF.test(String(input?.file_path ?? ''))
      ? 'evidence'
      : 'implementation';
  }
  if (name.startsWith('mcp__playwright__')) return 'evidence';
  return (
    BY_TOOL[name] ?? (name.startsWith('mcp__') ? 'task-admin' : 'analysis')
  );
};

const blocks = (event) =>
  Array.isArray(event.message?.content) ? event.message.content : [];

const readEvents = (file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line) => {
      try {
        const event = JSON.parse(line);
        const time = Date.parse(event.timestamp);
        const spoken = event.type === 'user' || event.type === 'assistant';
        return spoken && !Number.isNaN(time) ? [{ ...event, time }] : [];
      } catch {
        // blank, or half written by a running agent
        return [];
      }
    })
    .sort((a, b) => a.time - b.time);

// Each gap between two messages goes to the tool call that ends it: its run,
// or the model turn that wrote it. Text before a call counts towards that call.
const summarise = (file) => {
  const events = readEvents(file);
  if (events.length === 0) return null;
  const calls = new Map();
  const tools = {};
  const messages = new Map();
  for (const event of events) {
    if (event.type !== 'assistant') continue;
    for (const block of blocks(event)) {
      if (block.type !== 'tool_use' || calls.has(block.id)) continue;
      calls.set(block.id, categoryOf(block));
      const name = TOOL_NAME.test(block.name) ? block.name : 'other';
      tools[name] = (tools[name] ?? 0) + 1;
    }
    const { id, model, usage } = event.message ?? {};
    if (!usage || !TOOL_NAME.test(model ?? '')) continue;
    // one message is logged once per content block
    const seen = messages.get(id) ?? { model, usage: {} };
    for (const [key, field] of Object.entries(TOKENS)) {
      seen.usage[key] = Math.max(seen.usage[key] ?? 0, usage[field] ?? 0);
    }
    messages.set(id, seen);
  }

  const results = (event) =>
    blocks(event).filter((block) => block.type === 'tool_result');
  const turnCategory = (from) => {
    for (const event of events.slice(from)) {
      if (event.type === 'user') break;
      const call = blocks(event).find((block) => block.type === 'tool_use');
      if (call) return calls.get(call.id);
    }
    return 'report';
  };
  const millis = {};
  for (let index = 1; index < events.length; index += 1) {
    const event = events[index];
    const category =
      event.type === 'assistant'
        ? turnCategory(index)
        : (calls.get(results(event)[0]?.tool_use_id) ?? 'waiting');
    millis[category] =
      (millis[category] ?? 0) + event.time - events[index - 1].time;
  }

  const models = {};
  for (const { model, usage } of messages.values()) {
    const total = (models[model] ??= {
      input: 0,
      output: 0,
      cacheWrite: 0,
      cacheRead: 0,
    });
    for (const key of Object.keys(TOKENS)) total[key] += usage[key];
  }
  const meta = file.replace(/\.jsonl$/, '.meta.json');
  const type = existsSync(meta)
    ? JSON.parse(readFileSync(meta, 'utf8')).agentType
    : undefined;
  const start = events[0].time;
  const end = events.at(-1).time;
  return {
    agent: basename(file, '.jsonl'),
    type: TOOL_NAME.test(type ?? '') ? type : 'main',
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    seconds: (end - start) / 1000,
    categories: Object.fromEntries(
      CATEGORIES.filter((name) => name in millis).map((name) => [
        name,
        millis[name] / 1000,
      ]),
    ),
    tools: Object.fromEntries(Object.entries(tools).sort()),
    models,
  };
};

const markdown = (agents) => {
  const table = (head, rows) =>
    [head, head.map(() => '---'), ...rows]
      .map((row) => `| ${row.join(' | ')} |`)
      .join('\n');
  const used = CATEGORIES.filter((name) =>
    agents.some((agent) => name in agent.categories),
  );
  const seconds = (value) => Math.round(value ?? 0);
  return [
    '# Agent times',
    '## Seconds per category',
    table(
      ['agent', 'type', 'start (UTC)', 'end (UTC)', 'total', ...used],
      agents.map((agent) => [
        agent.agent,
        agent.type,
        agent.start,
        agent.end,
        seconds(agent.seconds),
        ...used.map((name) => seconds(agent.categories[name])),
      ]),
    ),
    '## Tokens per model',
    table(
      ['agent', 'model', 'input', 'output', 'cache write', 'cache read'],
      agents.flatMap((agent) =>
        Object.entries(agent.models).map(([model, usage]) => [
          agent.agent,
          model,
          ...Object.keys(TOKENS).map((key) => usage[key]),
        ]),
      ),
    ),
    '## Tool calls',
    table(
      ['agent', 'tools'],
      agents.map((agent) => [
        agent.agent,
        Object.entries(agent.tools)
          .map(([name, count]) => `${name} ${count}`)
          .join(', '),
      ]),
    ),
  ].join('\n\n');
};

// Claude Code files sessions under the start folder; a worktree shares the main one
const sessionDir = () => {
  const common = execFileSync(
    'git',
    ['rev-parse', '--path-format=absolute', '--git-common-dir'],
    { encoding: 'utf8' },
  ).trim();
  const project = join(
    process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'),
    'projects',
    dirname(common).replace(/[^a-zA-Z0-9]/g, '-'),
  );
  const running = process.env.CLAUDE_CODE_SESSION_ID;
  if (running && existsSync(join(project, running)))
    return join(project, running);
  const sessions = (existsSync(project) ? readdirSync(project) : [])
    .map((name) => join(project, name, 'subagents'))
    .filter((dir) => existsSync(dir))
    .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs);
  if (sessions.length === 0)
    throw new Error(`agent:times: no session in ${project}`);
  return dirname(sessions.at(-1));
};

const transcripts = (path) => {
  if (!statSync(path).isDirectory()) return [path];
  const nested = join(path, 'subagents');
  const dir = existsSync(nested) ? nested : path;
  return readdirSync(dir)
    .filter((name) => name.endsWith('.jsonl'))
    .map((name) => join(dir, name));
};

const args = process.argv.slice(2);
const out = args
  .find((arg) => arg.startsWith('--out='))
  ?.slice('--out='.length);
const paths = args.filter((arg) => !arg.startsWith('--'));
// pnpm runs scripts in the repo root: resolve against the caller's folder
const from = process.env.INIT_CWD ?? process.cwd();
const agents = (
  paths.length ? paths.map((path) => resolve(from, path)) : [sessionDir()]
)
  .flatMap(transcripts)
  .map(summarise)
  .filter(Boolean)
  .sort((a, b) => a.start.localeCompare(b.start));
if (agents.length === 0) throw new Error('agent:times: no transcript messages');
const report = args.includes('--json')
  ? JSON.stringify(agents, null, 2)
  : markdown(agents);
if (out) {
  const file = resolve(from, out);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${report}\n`);
  console.log(file);
} else console.log(report);
