import { describe, expect, expectTypeOf, it } from 'vitest';
import { config } from '../config.js';
import type { Config } from '../config.js';
import { buildIn } from './support.js';
import type { Files } from './support.js';

const rules = { g: { r: { doc: 'do r' } } };

const build = async (
  commands: Config['commands'],
  { sources = {}, ...rest }: Partial<Config> & { sources?: Files } = {},
) => {
  const docs = await buildIn(
    {
      output: [{ path: '.claude', root: 'CLAUDE.md' }],
      rules,
      commands,
      ...rest,
    },
    // hook scripts live next to `.nitpick/`, in the project root
    { '../scripts/prepare.mjs': '', ...sources },
  );
  return {
    ...docs,
    text: (...path: string[]) => String(docs.read('.claude', ...path) ?? ''),
  };
};

const go = { doc: 'Do it.', frontmatter: { description: 'Go' } };

describe('Commands work when', () => {
  it('writes a command with its frontmatter and links', async () => {
    const { problems, text } = await build({
      go: {
        doc: ({ ref }) => `Follow ${ref('r')}.`,
        frontmatter: { description: 'Go: now', 'argument-hint': '[a] [b]' },
      },
    });

    expect(problems).toEqual([]);
    expect(text('commands', 'go.md')).toBe(
      '---\ndescription: "Go: now"\nargument-hint: "[a] [b]"\n---\n\nFollow [r](../rules/g.md).\n',
    );
    expect(text('CLAUDE.md')).toContain(
      '## Command files\n\n- [go](commands/go.md)',
    );
    expect(text('settings.json')).toBe('');
  });

  it('runs the hook script when the user types the command', async () => {
    const { problems, text } = await build(
      {
        go: { ...go, hook: { script: 'scripts/prepare.mjs' } },
        slow: { ...go, hook: { script: 'scripts/prepare.mjs', timeout: 5 } },
      },
      { settings: { permissions: { allow: ['Read'] } } },
    );

    expect(problems).toEqual([]);
    expect(text('commands', 'go.md')).toContain(
      'disable-model-invocation: true',
    );
    const command = 'node "$CLAUDE_PROJECT_DIR/scripts/prepare.mjs"';
    expect(JSON.parse(text('settings.json'))).toEqual({
      permissions: { allow: ['Read'] },
      hooks: {
        UserPromptExpansion: [
          {
            matcher: '^go$',
            hooks: [{ type: 'command', command, timeout: 600 }],
          },
          {
            matcher: '^slow$',
            hooks: [{ type: 'command', command, timeout: 5 }],
          },
        ],
      },
    });
  });

  it('can be left out of the root file', async () => {
    const { text } = await build(
      { go },
      {
        output: [
          { path: '.claude', root: 'CLAUDE.md', toc: { commands: false } },
        ],
      },
    );

    expect(text('CLAUDE.md')).not.toContain('## Command files');
  });

  it('reports a missing hook script, a bad name and a missing doc file', async () => {
    const { problems } = await build({
      'a.b': go,
      go: { ...go, hook: { script: 'scripts/none.mjs' } },
      lost: { ...go, doc: { file: './none.md' } },
    });

    expect(problems).toEqual([
      'Command "a.b": use letters, digits, "_" or "-"',
      'Command "go": missing hook script scripts/none.mjs',
      'Command "lost": missing file ./none.md',
    ]);
  });

  it('reports hooks set both in settings and by a command', async () => {
    const { problems } = await build(
      { go: { ...go, hook: { script: 'scripts/prepare.mjs' } } },
      { settings: { hooks: {} } },
    );

    expect(problems).toEqual(['Settings "hooks" set twice (commands)']);
  });

  it('rejects an id already used by a rule', () => {
    expect(() => config({ rules, commands: { r: go } })).toThrow(
      'Duplicate unit id "r"',
    );
  });

  it('types ids and frontmatter', () => {
    config({
      rules,
      commands: {
        go: { ...go, doc: ({ ref }) => `${ref('r')} ${ref('go')}` },
      },
    });
    // @ts-expect-error: a command needs a description
    config({ rules, commands: { go: { doc: 'x', frontmatter: {} } } });
    expectTypeOf<
      NonNullable<Config['commands']>[string]['frontmatter']['description']
    >().toEqualTypeOf<string>();
  });
});
