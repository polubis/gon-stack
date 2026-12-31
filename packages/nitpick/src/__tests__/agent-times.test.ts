import { execFileSync } from 'node:child_process';
import { readFile, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { initRepo, tempDir, writeFiles } from './support.js';

const script = join(import.meta.dirname, '../../../../scripts/agent-times.mjs');

type Agent = {
  agent: string;
  type: string;
  start: string;
  end: string;
  seconds: number;
  categories: Record<string, number>;
  tools: Record<string, number>;
  models: Record<string, Record<string, number>>;
};

const at = (second: number) =>
  new Date(Date.UTC(2030, 0, 1, 0, 0, second)).toISOString();

const task = (second: number) => ({
  type: 'user',
  timestamp: at(second),
  message: { content: 'PRIVATE task text' },
});
const call = (
  second: number,
  id: string,
  name: string,
  input: object = {},
) => ({
  type: 'assistant',
  timestamp: at(second),
  message: {
    id: `msg-${id}`,
    model: 'claude-test-1',
    content: [{ type: 'tool_use', id, name, input }],
    usage: {
      input_tokens: 1,
      output_tokens: 10,
      cache_creation_input_tokens: 100,
      cache_read_input_tokens: 1000,
    },
  },
});
const result = (second: number, id: string) => ({
  type: 'user',
  timestamp: at(second),
  message: {
    content: [{ type: 'tool_result', tool_use_id: id, content: 'PRIVATE' }],
  },
});
const say = (second: number) => ({
  type: 'assistant',
  timestamp: at(second),
  message: { content: [{ type: 'text', text: 'PRIVATE answer' }] },
});

const log = (events: object[]) =>
  events.map((event) => JSON.stringify(event)).join('\n');

const run = (args: string[], cwd?: string, env: Record<string, string> = {}) =>
  execFileSync('node', [script, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, INIT_CWD: cwd ?? process.cwd(), ...env },
  });

const times = async (events: object[]): Promise<Agent> => {
  const dir = await tempDir();
  await writeFiles(dir, { 'agent-a.jsonl': log(events) });
  const [agent] = JSON.parse(run(['--json', dir])) as Agent[];
  return agent!;
};

const categoryOf = async (name: string, input: object) => {
  const { categories } = await times([
    task(0),
    call(1, 'a', name, input),
    result(2, 'a'),
  ]);
  return Object.keys(categories).join();
};

describe('agent times', () => {
  it('splits an agent run into categories which add up to its duration', async () => {
    const agent = await times([
      task(0),
      call(5, 'a', 'Read'),
      result(7, 'a'),
      call(10, 'b', 'Edit', { file_path: '/repo/a.ts' }),
      result(11, 'b'),
      call(20, 'c', 'Bash', { command: 'pnpm test' }),
      result(80, 'c'),
      say(84),
    ]);

    expect(agent).toMatchObject({
      agent: 'agent-a',
      start: at(0),
      end: at(84),
      seconds: 84,
      categories: {
        analysis: 7,
        implementation: 4,
        testing: 69,
        report: 4,
      },
      tools: { Bash: 1, Edit: 1, Read: 1 },
    });
  });

  it('counts time until the caller writes again as waiting', async () => {
    const agent = await times([task(0), say(2), task(62), say(63)]);

    expect(agent.categories).toEqual({ waiting: 60, report: 3 });
  });

  it.each([
    ['pnpm worktree:setup', 'setup'],
    ['flock "$(git rev-parse --git-dir)/x.lock" git commit -m "x"', 'commit'],
    ['node evidence.mjs --scenario s.mjs', 'evidence'],
    ['cat > /tmp/s.mjs <<EOF\nawait page.screenshot()\nEOF', 'implementation'],
    ['pnpm --filter parka exec playwright test --workers=2', 'testing'],
    ['cd /repo && npx vitest run', 'testing'],
    ['grep -rn "build" turbo.json', 'analysis'],
    [
      'cat > notes.md <<EOF\nthen git commit and pnpm test\nEOF',
      'implementation',
    ],
    ["python3 - <<'EOF'\nopen('a','w').write('x')\nEOF", 'implementation'],
    ['git log --oneline', 'analysis'],
    ['until [ -f done ]; do sleep 5; done; cat run.log', 'waiting'],
  ])('reads the command %j as %s', async (command, category) => {
    expect(await categoryOf('Bash', { command })).toBe(category);
  });

  it.each([
    ['mcp__parka__add_task_comment', {}, 'task-admin'],
    ['mcp__parka__request_attachment_upload', {}, 'evidence'],
    ['Write', { file_path: '/repo/.evidences/VYB-1/s.mjs' }, 'evidence'],
    ['ToolSearch', {}, 'setup'],
  ])('reads a %s call', async (name, input, category) => {
    expect(await categoryOf(name, input)).toBe(category);
  });

  it('counts the tokens of a message logged several times once', async () => {
    const message = call(1, 'a', 'Read');
    const agent = await times([task(0), message, message, result(2, 'a')]);

    expect(agent.models).toEqual({
      'claude-test-1': {
        input: 1,
        output: 10,
        cacheWrite: 100,
        cacheRead: 1000,
      },
    });
  });

  it('prints no message content, tool input or description', async () => {
    const dir = await tempDir();
    await writeFiles(dir, {
      'subagents/agent-a.jsonl': `${log([
        task(0),
        call(1, 'a', 'Bash', { command: 'echo PRIVATE' }),
        result(2, 'a'),
        say(3),
      ])}\n{"half written`,
      'subagents/agent-a.meta.json': JSON.stringify({
        agentType: 'factory',
        description: 'PRIVATE description',
      }),
    });

    const report = run([dir]) + run(['--json', dir]);

    expect(report).toContain('| agent-a | factory |');
    expect(report).not.toContain('PRIVATE');
  });

  it('writes the report of the latest session when given no path', async () => {
    const root = await tempDir();
    const repo = join(root, 'repo');
    await writeFiles(repo, { a: 'a' });
    initRepo(repo);
    const project = join(
      root,
      'config/projects',
      repo.replace(/[^a-zA-Z0-9]/g, '-'),
    );
    await writeFiles(project, {
      'old/subagents/agent-old.jsonl': log([task(0), say(1)]),
      'new/subagents/agent-new.jsonl': log([task(0), say(1)]),
    });
    await utimes(join(project, 'old/subagents'), 1, 1);

    run(['--out=out/times.md'], repo, {
      CLAUDE_CONFIG_DIR: join(root, 'config'),
      CLAUDE_CODE_SESSION_ID: '',
    });
    const report = await readFile(join(repo, 'out/times.md'), 'utf8');

    expect(report).toContain('agent-new');
    expect(report).not.toContain('agent-old');
  });
});
