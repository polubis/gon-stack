import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Config } from '../config.js';
import { buildIn } from './support.js';

const oneRule = (doc: Config['rules'][string][string]['doc']): Config => ({
  rules: { g: { r: { doc } } },
});

describe('Root docs work when', () => {
  it('start with the default heading', async () => {
    const { read } = await buildIn({ rules: {} });
    expect(read('.ai', 'AGENTS.md')).toBe('# Information for AI\n');
  });

  it('are replaced by an entry string', async () => {
    const { read } = await buildIn({
      rules: {},
      entry: { doc: '\n# Own\n\n' },
    });
    expect(read('.ai', 'AGENTS.md')).toBe('# Own\n');
  });

  it('are replaced by an entry callback with header and links', async () => {
    const { read, problems } = await buildIn({
      rules: { g: { r: { doc: 'x' } } },
      entry: { doc: ({ header, ref }) => `${header} ${ref('r')}` },
    });
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toBe(
      `# Information for AI [r](rules/g.md)\n\n## Rule files\n\n- [rules/g.md](rules/g.md)\n`,
    );
  });

  it('are replaced by an entry file with resolved refs', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {},
        refs: { k: './k.md' },
        entry: { doc: { file: './entry.md' } },
      },
      { 'entry.md': '# E {{ref:k}}\r\n', 'k.md': 'k' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toBe(
      '# E [k](references/k.md)\n\n## Reference files\n\n- [references/k.md](references/k.md)\n',
    );
  });

  it('report a missing entry file and write an empty entry', async () => {
    const { read, problems } = await buildIn({
      rules: {},
      entry: { doc: { file: './gone.md' } },
    });
    expect(problems).toEqual(['Entry: missing file ./gone.md']);
    expect(read('.ai', 'AGENTS.md')).toBe('\n');
  });
});

describe('Rule groups work when', () => {
  it('number the rules of a group in config order', async () => {
    const { read, keys } = await buildIn({
      rules: {
        git: {
          late: { doc: 'third' },
          first: { doc: 'first' },
        },
        ui: { x: { doc: 'x' } },
      },
    });
    expect(read('.ai', 'rules', 'git.md')).toBe(
      '## Git\n\n1. third\n2. first\n',
    );
    expect(read('.ai', 'AGENTS.md')).toContain(
      `## Rule files\n\n- [rules/git.md](rules/git.md)\n- [rules/ui.md](rules/ui.md)\n`,
    );
    expect(keys).toEqual([
      join('.ai', 'AGENTS.md'),
      join('.ai', 'rules', 'git.md'),
      join('.ai', 'rules', 'ui.md'),
    ]);
  });

  it('title the file after the group key', async () => {
    const { read } = await buildIn({
      rules: { 'unit-testing': { r: { doc: 'x' } } },
    });
    expect(read('.ai', 'rules', 'unit-testing.md')).toBe(
      '## Unit Testing\n\n1. x\n',
    );
  });

  it('report a group name that cannot be a file', async () => {
    const { problems } = await buildIn({
      rules: {
        'bad name': { r: { doc: 'x' } },
        same: { same: { doc: 'x' } },
      },
    });
    expect(problems).toEqual([
      'Group "bad name": use letters, digits, "_" or "-"',
      'Group "same": same name as a rule id file',
    ]);
  });
});

describe('Rule paths work when', () => {
  const scoped: Config = {
    rules: {
      g: { r: { doc: 'x' } },
      f: { own: { doc: { file: './own.md' } } },
    },
    paths: { g: ['**/*.{ts,tsx}'], own: ['src/**'] },
  };

  it('head group and file rules with their globs', async () => {
    const { read, problems } = await buildIn(scoped, { 'own.md': 'own\n' });
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'g.md')).toBe(
      '---\npaths:\n  - "**/*.{ts,tsx}"\n---\n\n## G\n\n1. x\n',
    );
    expect(read('.ai', 'rules', 'own.md')).toBe(
      '---\npaths:\n  - "src/**"\n---\n\nown\n',
    );
    expect(read('.ai', 'rules', 'f.md')).toBe('## F\n\n1. [own](own.md)\n');
  });

  it('report a key which has no rule file', async () => {
    const { problems } = await buildIn({
      rules: { g: { r: { doc: 'x' } } },
      paths: { r: ['src/**'] },
    });
    expect(problems).toEqual(['Paths "r": not a rule group or file rule']);
  });
});

describe('Rule docs work when', () => {
  it('link a group by its name from a rule doc', async () => {
    const { read } = await buildIn({
      rules: {
        g: { a: { doc: ({ ref }) => `see ${ref('g')}` } },
      },
    });
    expect(read('.ai', 'rules', 'g.md')).toBe('## G\n\n1. see [g](g.md)\n');
  });

  it('inline strings and callbacks in the group file', async () => {
    const { read } = await buildIn({
      rules: {
        g: {
          a: { doc: 'plain' },
          b: { doc: ({ ref }) => `to ${ref('a')}` },
        },
      },
    });
    expect(read('.ai', 'rules', 'g.md')).toBe(
      '## G\n\n1. plain\n2. to [a](g.md)\n',
    );
  });

  it('write a file doc as its own file and link it from the group', async () => {
    const { read, problems } = await buildIn(
      {
        rules: { g: { r: { doc: { file: './r.md' } } } },
        refs: { 'x/k': './k.md' },
      },
      { 'r.md': 'see {{ref:x/k}} and {{ref:x/k}}\r\n', 'k.md': '' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'g.md')).toContain('1. [r](r.md)');
    expect(read('.ai', 'rules', 'r.md')).toBe(
      'see [x/k](../references/x/k.md) and [x/k](../references/x/k.md)\n',
    );
    expect(read('.ai', 'AGENTS.md')).not.toContain('r.md');
  });

  it('keep an unlisted file doc out of the group file but still write it', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {
          g: {
            r: { doc: { file: './r.md' }, unlisted: true },
            s: { doc: 'shown' },
          },
        },
      },
      { 'r.md': 'hidden\n' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'g.md')).not.toContain('r.md');
    expect(read('.ai', 'rules', 'g.md')).toContain('1. shown');
    expect(read('.ai', 'rules', 'r.md')).toBe('hidden\n');
  });

  it('report a missing doc file and unknown refs per occurrence', async () => {
    const { problems } = await buildIn(
      {
        rules: {
          g: {
            a: { doc: { file: './gone.md' } },
            b: { doc: { file: './b.md' } },
          },
        },
      },
      { 'b.md': '{{ref:q}} {{ref:q}}' },
    );
    expect(problems).toEqual([
      'Rule "a": missing file ./gone.md',
      'Rule "b": unknown ref "q"',
      'Rule "b": unknown ref "q"',
    ]);
  });

  it('require fix next to run', async () => {
    const { problems } = await buildIn({
      rules: {
        g: {
          a: { doc: 'a', run: () => {} },
          b: { doc: 'b', run: () => {}, fix: 'f' },
        },
      },
    } as unknown as Config);
    expect(problems).toEqual(['Rule "a": fix is required when run is defined']);
  });

  it('report ref ids and file keys that are unknown at runtime', async () => {
    const { problems, read } = await buildIn(
      oneRule(({ ref, file }) => `${ref('ghost')} ${file('nope')}`),
    );
    expect(problems).toEqual([
      'Rule "r": unknown ref "ghost"',
      'Rule "r": unknown ref "nope"',
    ]);
    expect(read('.ai', 'rules', 'g.md')).toContain('ghost nope');
  });
});

describe('Insert works when', () => {
  it('inlines a trimmed file with LF endings and resolved refs', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {
          g: {
            r: {
              doc: ({ insert }) => `a ${insert('i')} b`,
            },
          },
        },
        refs: { i: './i.md', k: './k.md' },
      },
      { 'i.md': '\r\nbody {{ref:k}}\r\n\r\n', 'k.md': 'k' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'g.md')).toContain(
      '1. a body [k](../references/k.md) b',
    );
  });

  it('lowers headings one level and keeps fenced code as is', async () => {
    const { read } = await buildIn(
      {
        rules: {},
        agents: { a: { doc: ({ insert }) => insert('i') } },
        refs: { i: './i.md' },
      },
      { 'i.md': '# T\n\n```md\n# keep\n```\n\n## S\n' },
    );
    expect(read('.ai', 'agents', 'a.md')).toBe(
      '## T\n\n```md\n# keep\n```\n\n### S\n',
    );
  });

  it('reports an unknown key at runtime', async () => {
    const { problems } = await buildIn(
      oneRule(({ insert }) => insert('ghost' as never)),
    );
    expect(problems).toEqual(['Rule "r": unknown ref "ghost"']);
  });

  it('reports a missing file and inlines nothing', async () => {
    const { read, problems } = await buildIn({
      rules: {},
      agents: { a: { doc: ({ insert }) => `[${insert('gone')}]` } },
      refs: { gone: './gone.md' },
    });
    expect(problems).toEqual(['Knowledge "gone": missing file ./gone.md']);
    expect(read('.ai', 'agents', 'a.md')).toBe('[]\n');
  });
});

describe('Agents work when', () => {
  it('write one file per agent and list them in the root', async () => {
    const { read, problems } = await buildIn(
      {
        rules: { g: { r: { doc: 'r' } } },
        agents: {
          plain: { doc: ' Plain ' },
          fn: { doc: ({ ref }) => `to ${ref('plain')} ${ref('r')}` },
          file: { doc: { file: './a.md' } },
        },
      },
      { 'a.md': 'from file' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'agents', 'plain.md')).toBe('Plain\n');
    expect(read('.ai', 'agents', 'fn.md')).toBe(
      'to [plain](plain.md) [r](../rules/g.md)\n',
    );
    expect(read('.ai', 'agents', 'file.md')).toBe('from file\n');
    expect(read('.ai', 'AGENTS.md')).toContain(
      '## Agent files\n\n- [agents/plain.md](agents/plain.md)\n- [agents/fn.md](agents/fn.md)\n- [agents/file.md](agents/file.md)\n',
    );
  });

  it('put frontmatter before the body', async () => {
    const { read } = await buildIn({
      rules: {},
      agents: {
        a: { doc: 'Body', frontmatter: { name: 'a', description: 'An agent' } },
      },
    });
    expect(read('.ai', 'agents', 'a.md')).toBe(
      '---\nname: a\ndescription: An agent\n---\n\nBody\n',
    );
  });

  it('report a missing doc file and write an empty body', async () => {
    const { read, problems } = await buildIn({
      rules: {},
      agents: { a: { doc: { file: './gone.md' } } },
    });
    expect(problems).toEqual(['Agent "a": missing file ./gone.md']);
    expect(read('.ai', 'agents', 'a.md')).toBe('\n');
  });

  it('report an id shared by rules and agents', async () => {
    const { problems } = await buildIn({
      rules: {
        a: { x: { doc: '1' } },
        b: { x: { doc: '2' } },
      },
      agents: { x: { doc: '3' } },
    });
    expect(problems).toEqual(['Duplicate id "x"', 'Duplicate id "x"']);
  });
});

describe('Table of contents works when', () => {
  const agents = { a: { doc: 'Body' } };
  const skills = { demo: { source: './skills/demo' } };
  const sources = {
    'skills/demo/SKILL.md':
      '---\nname: demo\ndescription: "Does demo"\n---\n\n# Demo\n',
  };

  it('lists agents and skills by default', async () => {
    const { read, problems } = await buildIn(
      { rules: {}, agents, skills },
      sources,
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toContain('## Agent files');
    expect(read('.ai', 'AGENTS.md')).toContain('## Skill files');
  });

  it('hides the agent list but still writes agent files', async () => {
    const { read, problems } = await buildIn({
      rules: {},
      agents,
      output: [{ path: '.ai', root: 'AGENTS.md', toc: { agents: false } }],
    });
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).not.toContain('## Agent files');
    expect(read('.ai', 'agents', 'a.md')).toBe('Body\n');
  });

  it('hides the rule and reference lists but still writes their files', async () => {
    const { read, problems } = await buildIn(
      {
        rules: { g: { r: { doc: 'Body' } } },
        refs: { k: './k.md' },
        output: [
          {
            path: '.ai',
            root: 'AGENTS.md',
            toc: { rules: false, refs: false },
          },
        ],
      },
      { 'k.md': 'ref\n' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).not.toContain('## Rule files');
    expect(read('.ai', 'AGENTS.md')).not.toContain('## Reference files');
    expect(read('.ai', 'rules', 'g.md')).toContain('1. Body');
    expect(read('.ai', 'references', 'k.md')).toBe('ref\n');
  });

  it('lists a listed reference even when the reference list is hidden', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {},
        refs: { k: './k.md', j: { file: './j.md', listed: true } },
        output: [
          {
            path: '.ai',
            root: 'AGENTS.md',
            toc: { refs: false },
          },
        ],
      },
      { 'k.md': 'ref\n', 'j.md': 'ref\n' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toContain('## Reference files');
    expect(read('.ai', 'AGENTS.md')).toContain('references/j.md');
    expect(read('.ai', 'AGENTS.md')).not.toContain('references/k.md');
    expect(read('.ai', 'references', 'k.md')).toBe('ref\n');
  });

  it('lists the group of a listed rule even when the rule list is hidden', async () => {
    const { read, problems } = await buildIn({
      rules: {
        g: { r: { doc: 'Body', listed: true } },
        h: { s: { doc: 'Other' } },
      },
      output: [{ path: '.ai', root: 'AGENTS.md', toc: { rules: false } }],
    });
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toContain('- [rules/g.md](rules/g.md)');
    expect(read('.ai', 'AGENTS.md')).not.toContain('rules/h.md');
  });

  it('hides the skill list but still copies skill files', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {},
        skills,
        output: [{ path: '.ai', root: 'AGENTS.md', toc: { skills: false } }],
      },
      sources,
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).not.toContain('## Skill files');
    expect(read('.ai', 'skills', 'demo', 'SKILL.md')).toContain('# Demo');
  });
});

describe('Refs work when', () => {
  it('link nested keys relative to their own folders and keep lookalikes', async () => {
    const { read, problems } = await buildIn(
      { rules: {}, refs: { 'x/a': './a.md', b: './b.md', c: './c.md' } },
      {
        'a.md': '{{ref:b}} {{ref:b}}',
        'b.md': '{{ref:}} {{ref: b}} {{ref:x/a}}',
        'c.md': '',
      },
    );
    expect(problems).toEqual(['Reference cycle: x/a -> b -> x/a']);
    expect(read('.ai', 'references', 'x', 'a.md')).toBe(
      '[b](../b.md) [b](../b.md)',
    );
    expect(read('.ai', 'references', 'b.md')).toBe(
      '{{ref:}} {{ref: b}} [x/a](x/a.md)',
    );
    expect(read('.ai', 'references', 'c.md')).toBe('');
  });

  it('allow a diamond and report a self reference, unknown refs and cycles once', async () => {
    const diamond = await buildIn(
      {
        rules: {},
        refs: { a: './a.md', b: './b.md', c: './c.md', d: './d.md' },
      },
      {
        'a.md': '{{ref:b}}{{ref:c}}',
        'b.md': '{{ref:d}}',
        'c.md': '{{ref:d}}',
        'd.md': '',
      },
    );
    expect(diamond.problems).toEqual([]);
    const bad = await buildIn(
      { rules: {}, refs: { a: './a.md', b: './b.md' } },
      { 'a.md': '{{ref:a}} {{ref:x}}', 'b.md': '{{ref:a}}' },
    );
    expect(bad.problems).toEqual([
      'Knowledge "a": references itself',
      'Knowledge "a": unknown ref "x"',
    ]);
  });

  it('link every ref inside an entry insert', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {},
        refs: { a: './a.md', b: './b.md' },
        entry: { doc: ({ insert }) => insert('a') },
      },
      { 'a.md': 'see {{ref:b}}', 'b.md': 'b' },
    );

    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toContain('see [b](references/b.md)');
  });

  it('report a missing file only once', async () => {
    const { problems } = await buildIn({ rules: {}, refs: { a: './gone.md' } });
    expect(problems).toEqual(['Knowledge "a": missing file ./gone.md']);
  });
});

describe('Outputs work when', () => {
  const setup = (output: { path: string; root: string }[]) =>
    buildIn(
      {
        output,
        rules: { g: { x: { doc: { file: './x.md' } } } },
        refs: { k: './k.md' },
      },
      { 'k.md': 'leaf', 'x.md': 'x' },
    );

  it('full docs are written only for the first output', async () => {
    const { problems, keys, read } = await setup([
      { path: '.ai', root: 'CLAUDE.md' },
      { path: '.ai', root: 'AGENTS.md' },
    ]);
    expect(problems).toEqual([]);
    expect(keys).toEqual([
      join('.ai', 'CLAUDE.md'),
      join('.ai', 'rules', 'g.md'),
      join('.ai', 'rules', 'x.md'),
      join('.ai', 'references', 'k.md'),
      join('.ai', 'AGENTS.md'),
    ]);
    expect(read('.ai', 'rules', 'g.md')).toContain('1. [x](x.md)');
  });

  it('every next output points to the first one', async () => {
    const { read } = await setup([
      { path: '.ai', root: 'CLAUDE.md' },
      { path: '.ai', root: 'AGENTS.md' },
      { path: 'docs/nested', root: 'RULES.md' },
    ]);
    expect(read('.ai', 'AGENTS.md')).toBe(
      'Follow instructions here: [CLAUDE.md](CLAUDE.md)\n',
    );
    expect(read('docs', 'nested', 'RULES.md')).toBe(
      'Follow instructions here: [CLAUDE.md](../../.ai/CLAUDE.md)\n',
    );
  });

  it('an empty list falls back to the default output', async () => {
    const { read } = await setup([]);
    expect(read('.ai', 'AGENTS.md')).toContain('## Rule files');
  });

  it('each rule has the path of the file that documents it', async () => {
    const { rulePaths } = await buildIn(
      {
        output: [{ path: 'out\\dir', root: 'R.md' }],
        rules: {
          g: {
            a: { doc: 'a' },
            b: { doc: { file: './b.md' } },
          },
        },
      },
      { 'b.md': 'b' },
    );
    expect(Object.fromEntries(rulePaths)).toEqual({
      a: 'out/dir/rules/g.md',
      b: 'out/dir/rules/b.md',
    });
  });
});

describe('Settings generation works when', () => {
  const setup = async (settings: Config['settings']) => {
    const { files, problems, keys } = await buildIn({
      output: [
        { path: 'out', root: 'A.md' },
        { path: 'other', root: 'B.md' },
      ],
      settings,
      rules: {},
    });
    return { files, problems, keys };
  };
  const find = (keys: string[], name: string) =>
    keys.find((key) => key.endsWith(name));

  it('settings are written only under the first output', async () => {
    const { files, keys, problems } = await setup({
      permissions: { allow: ['Bash(ls)'] },
      env: { MODE: 'dev' },
    });
    expect(problems).toEqual([]);
    expect(keys.filter((key) => key.includes('settings'))).toHaveLength(1);
    expect(
      [...files].find(([file]) => file.endsWith('settings.json'))?.[1],
    ).toBe(
      '{\n  "permissions": {\n    "allow": [\n      "Bash(ls)"\n    ]\n  },\n  "env": {\n    "MODE": "dev"\n  }\n}\n',
    );
    expect(find(keys, '.mcp.json')).toBeUndefined();
  });

  it('the local name is used and extra keys pass through', async () => {
    const { files } = await setup({
      name: 'settings.local.json',
      model: 'opus',
    });
    expect(
      [...files].find(([file]) => file.endsWith('settings.local.json'))?.[1],
    ).toBe('{\n  "model": "opus"\n}\n');
  });

  it('servers go to .mcp.json and are enabled', async () => {
    const { files, problems } = await setup({
      mcp: {
        local: { command: 'npx', args: ['x'], env: { TOKEN: '${TOKEN}' } },
        remote: { type: 'http', url: 'https://a.b', headers: { A: '${A:-x}' } },
      },
    });
    expect(problems).toEqual([]);
    const text = (name: string) =>
      String([...files].find(([file]) => file.endsWith(name))?.[1] ?? '');
    expect(JSON.parse(text('.mcp.json'))).toEqual({
      mcpServers: {
        local: { command: 'npx', args: ['x'], env: { TOKEN: '${TOKEN}' } },
        remote: { type: 'http', url: 'https://a.b', headers: { A: '${A:-x}' } },
      },
    });
    expect(JSON.parse(text('settings.json'))).toEqual({
      enabledMcpjsonServers: ['local', 'remote'],
    });
  });

  it('an empty mcp writes no .mcp.json', async () => {
    const { keys } = await setup({ mcp: {} });
    expect(find(keys, '.mcp.json')).toBeUndefined();
  });

  it('literal secrets, a bad name and an empty server are reported', async () => {
    const { problems } = await setup({
      name: 'x.json' as 'settings.json',
      env: { API_KEY: 'abc', LONG: 'abcdefghijklmnopqrstuvwxyz' },
      mcp: {
        ' ': { command: 'a', env: { SECRET: 'x' } },
        r: { type: 'sse', url: 'u', headers: { Authorization: 'Bearer x' } },
      },
    });
    expect(problems).toEqual([
      'Settings name "x.json": use settings.json or settings.local.json',
      'Settings mcp: empty server name',
      'Settings mcp " " env "SECRET": looks like a literal secret, use ${VAR} expansion',
      'Settings mcp "r" headers "Authorization": looks like a literal secret, use ${VAR} expansion',
      'Settings env "API_KEY": looks like a literal secret, use ${VAR} expansion',
      'Settings env "LONG": looks like a literal secret, use ${VAR} expansion',
    ]);
  });
});

describe('Rule refs work when', () => {
  it('are merged into refs and linked from the rule file', async () => {
    const { read, problems } = await buildIn(
      {
        rules: {
          g: {
            r: {
              doc: { file: './r.md' },
              refs: { k: './k.md' },
            },
          },
        },
      },
      { 'r.md': 'See {{ref:k}}.', 'k.md': 'K\n' },
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'r.md')).toBe('See [k](../references/k.md).');
    expect(read('.ai', 'references', 'k.md')).toBe('K\n');
  });

  it('report a config ref key that points to another file', async () => {
    const { problems } = await buildIn(
      {
        rules: {
          g: { r: { doc: 'x', refs: { k: './a.md' } } },
        },
        refs: { k: './b.md' },
      },
      { 'a.md': 'a', 'b.md': 'b' },
    );
    expect(problems).toEqual([
      'Knowledge "k": rule "r" and config point to different files',
    ]);
  });

  it('accept the same key pointing to the same file', async () => {
    const { problems } = await buildIn(
      {
        rules: {
          g: { r: { doc: 'x', refs: { k: './k.md' } } },
        },
        refs: { k: './k.md' },
      },
      { 'k.md': 'K' },
    );
    expect(problems).toEqual([]);
  });
});

describe('Listed rule refs work when', () => {
  const output = [{ path: '.ai', root: 'AGENTS.md', toc: { refs: false } }];

  it('a ref a rule marks as listed stays in the root file', async () => {
    const { read, problems } = await buildIn(
      {
        output,
        rules: {
          g: {
            r: {
              doc: 'x',
              refs: {
                shown: { file: './s.md', listed: true },
                quiet: { file: './q.md' },
              },
            },
          },
        },
      },
      { 's.md': 's', 'q.md': 'q' },
    );

    expect(problems).toEqual([]);
    expect(read('.ai', 'AGENTS.md')).toContain('references/shown.md');
    expect(read('.ai', 'AGENTS.md')).not.toContain('references/quiet.md');
    expect(read('.ai', 'references', 'quiet.md')).toBe('q');
  });
});

describe('Reference values work when', () => {
  const build = (values?: Record<string, string>) =>
    buildIn(
      { rules: {}, refs: { k: { file: './k.md', values } } },
      { 'k.md': 'Allowed: {{value:names}}\n' },
    );

  it('fill the placeholders of the file', async () => {
    const { read, problems } = await build({ names: 'a, b' });
    expect(problems).toEqual([]);
    expect(read('.ai', 'references', 'k.md')).toBe('Allowed: a, b\n');
  });

  it('report a placeholder without a value', async () => {
    const { problems } = await build();
    expect(problems).toEqual(['Knowledge "k": no value "names"']);
  });
});
