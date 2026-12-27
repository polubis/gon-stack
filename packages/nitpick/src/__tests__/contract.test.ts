import { describe, expect, expectTypeOf, it } from 'vitest';
import { config, listRules } from '../config.js';
import type { ListedRule } from '../config.js';
import { buildIn } from './support.js';

describe('Config contract types work when', () => {
  it('suggests every rule and agent id in ref and every refs key in file', () => {
    config({
      rules: {
        a11y: {
          kb: { doc: () => 'kb' },
          wcag: {
            doc: ({ ref, file }) => {
              expectTypeOf(ref)
                .parameter(0)
                .toEqualTypeOf<
                  'kb' | 'wcag' | 'style' | 'repo' | 'claude' | 'a11y' | 'ui'
                >();
              expectTypeOf(file).parameter(0).toEqualTypeOf<'guide'>();
              return `${ref('kb')} ${ref('repo')} ${file('guide')}`;
            },
          },
        },
        ui: { style: { doc: 'plain' } },
      },
      agents: {
        repo: { doc: 'Repo agent' },
        claude: { doc: ({ ref }) => ref('style') },
      },
      refs: { guide: './guide.md' },
    });
  });

  it('types ref when every agent doc is a callback', () => {
    config({
      rules: {
        g: {
          r: {
            doc: ({ ref }) => {
              expectTypeOf(ref)
                .parameter(0)
                .toEqualTypeOf<'r' | 'a' | 'b' | 'g'>();
              return ref('a');
            },
          },
        },
      },
      agents: {
        a: { doc: ({ ref }) => ref('r') + ref('b') },
        b: { doc: ({ ref }) => ref('a') },
      },
    });
    config({
      rules: { g: { r: { doc: 'r' } } },
      agents: {
        // @ts-expect-error typo inside an all-callback agents object
        a: { doc: ({ ref }) => ref('nope') },
      },
    });
    config({
      rules: {
        g: {
          // @ts-expect-error typo in a rule next to all-callback agents
          r: { doc: ({ ref }) => ref('nope') },
        },
      },
      agents: { a: { doc: ({ ref }) => ref('r') } },
    });
  });

  it('rejects a ref typo in rules, agents and entry', () => {
    config({
      rules: {
        // @ts-expect-error unknown rule id
        a: { x: { doc: ({ ref }) => ref('nope') } },
      },
    });
    config({
      rules: { a: { x: { doc: 'x' } } },
      // @ts-expect-error unknown id in agent
      agents: { y: { doc: ({ ref }) => ref('nope') } },
    });
    config({
      rules: { a: { x: { doc: 'x' } } },
      // @ts-expect-error unknown id in entry
      entry: { doc: ({ ref }) => ref('nope') },
    });
  });

  it('rejects a file key that is not in refs', () => {
    config({
      rules: {
        // @ts-expect-error unknown refs key
        a: { x: { doc: ({ file }) => file('nope') } },
      },
      refs: { guide: './guide.md' },
    });
  });

  it('accepts a string, a file or a callback with insert as doc everywhere', () => {
    config({
      entry: {
        doc: ({ insert, header }) => {
          expectTypeOf(insert).toEqualTypeOf<(key: 'a' | 'c') => string>();
          return `${header}${insert('a')}`;
        },
      },
      rules: {
        g: {
          s: { doc: 'text' },
          f: { doc: { file: './f.md' } },
          c: { doc: ({ insert }) => insert('c') },
        },
      },
      agents: { a: { doc: { file: './a.md' } }, b: { doc: 'b' } },
      refs: { a: './a.md', c: './c.md' },
    });
    config({ rules: {}, entry: { doc: { file: './entry.md' } } });
  });

  it('rejects an insert key that is not in refs and a doc of another type', () => {
    config({
      rules: {
        // @ts-expect-error unknown refs key
        g: { a: { doc: ({ insert }) => insert('nope') } },
      },
      refs: { guide: './guide.md' },
    });
    config({
      rules: {
        // @ts-expect-error doc cannot be a number
        g: { a: { doc: 1 } },
      },
    });
  });

  it('rejects unknown and legacy fields', () => {
    config({
      rules: {
        a: {
          // @ts-expect-error legacy field name
          x: { doc: 'x', instructions: 'x' },
        },
      },
    });
    config({
      // @ts-expect-error unknown top-level field
      knowledge: {},
      rules: { a: { x: { doc: 'x' } } },
    });
  });

  it('rejects missing fields', () => {
    config({
      rules: {
        // @ts-expect-error doc is required
        a: { x: {} },
      },
    });
  });

  it('requires a command for a stdio server and a url for a remote one', () => {
    config({
      settings: {
        mcp: {
          // @ts-expect-error command is required
          a: { args: [] },
          // @ts-expect-error url is required
          b: { type: 'http' },
        },
      },
      rules: {},
    });
  });

  it('allows run only on rules and requires fix next to it', () => {
    config({
      rules: {
        a: {
          x: { doc: 'x', run: () => {}, fix: 'how' },
          // @ts-expect-error fix is required with run
          y: { doc: 'y', run: () => {} },
        },
      },
      agents: {
        // @ts-expect-error agents cannot run
        z: { doc: 'z', run: () => {} },
      },
    });
  });
});

describe('Config contract runtime works when', () => {
  it('throws on an id repeated across groups', () => {
    expect(() =>
      config({
        rules: {
          a: { x: { doc: 'x' } },
          b: { x: { doc: 'x' } },
        },
      }),
    ).toThrow('Duplicate unit id "x"');
  });

  it('throws on an id shared by a rule and an agent', () => {
    expect(() =>
      config({
        rules: { a: { x: { doc: 'x' } } },
        agents: { x: { doc: 'x' } },
      }),
    ).toThrow('Duplicate unit id "x"');
  });

  it('reports a missing refs file in the docs verification step', async () => {
    const { problems } = await buildIn(
      config({
        rules: { a: { x: { doc: 'x' } } },
        refs: { gone: './gone.md' },
      }),
    );
    expect(problems).toEqual(['Knowledge "gone": missing file ./gone.md']);
  });

  it('survives rules and agents that reference each other', async () => {
    const { problems, read } = await buildIn(
      config({
        rules: {
          g: {
            a: { doc: ({ ref }) => `to ${ref('b')}` },
            b: { doc: ({ ref }) => `to ${ref('a')}` },
          },
        },
        agents: {
          me: { doc: ({ ref }) => `see ${ref('me')}` },
        },
      }),
    );
    expect(problems).toEqual([]);
    expect(read('.ai', 'rules', 'g.md')).toContain('1. to [b](g.md)');
    expect(read('.ai', 'agents', 'me.md')).toBe('see [me](me.md)\n');
  });
});

describe('Rule listing works when', () => {
  it('gives each rule its id and group in config order', () => {
    const value = config({
      rules: {
        b: { y: { doc: 'y' }, x: { doc: 'x' } },
        a: { z: { doc: 'z' } },
      },
    });

    const listed = listRules(value);

    expectTypeOf(listed).toEqualTypeOf<ListedRule[]>();
    expect(listed.map(({ group, id }) => `${group}/${id}`)).toEqual([
      'b/y',
      'b/x',
      'a/z',
    ]);
  });

  it('gives back the config as written', () => {
    const value = { rules: { g: { r: { doc: 'x' } } } };

    expect(config(value)).toBe(value);
  });
});
