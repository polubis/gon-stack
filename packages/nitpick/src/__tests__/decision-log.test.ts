import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  decisionLog,
  decisionLogTemplateReference,
  validateDecisionLog,
} from '../rules/decision-log.js';
import { run } from '../run.js';
import {
  captureOutput,
  commit,
  git,
  project,
  sourcePath,
  writeFiles,
} from './support.js';

const rulePath = sourcePath('rules', 'decision-log.ts');
const configPath = sourcePath('config.ts');

const CONFIG = String.raw`import { config } from '${configPath}';
import { decisionLog } from '${rulePath}';
export default config({
  rules: {
    general: {
      'decision-log': decisionLog({
        scopes: [/^(repo|claude|nitpick)$/, /^(parka|uih)(\/[a-z0-9-]+)*$/],
      }),
    },
  },
});`;

const NAME = 'decisions/20261011-120000-none-parka-add-thing.md';
const OTHER = 'decisions/20261010-090000-none-parka-order-tiles.md';
const SAME_SLUG = 'decisions/20261010-090000-none-parka-add-thing.md';

const doc = (
  fields: Record<string, string | undefined> = {},
  body = '- Add the thing\n',
) => {
  const all = {
    ticket: 'none',
    scope: 'parka/dashboard',
    summary: 'Add the thing to dashboard',
    why: 'The thing was missing for users',
    ...fields,
  };
  const head = Object.entries(all)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) =>
      value?.startsWith('\n') ? `${key}:${value}` : `${key}: ${value}`,
    )
    .join('\n');
  return `---\n${head}\n---\n\n${body}`;
};

const { text: output } = captureOutput();

const MESSAGE = { 'msg.txt': 'feat(x): y\n\n- z\n' };

const check = (root: string) =>
  run(['--check', '--commit-msg', 'msg.txt'], root);

const commitCheck = async (
  committed: Record<string, string>,
  staged: Record<string, string>,
  moves: [string, string][] = [],
) => {
  const root = await project(CONFIG, { ...MESSAGE, ...committed });
  commit(root, 'init');
  await run(['--sync'], root);
  commit(root, 'sync');
  for (const [from, to] of moves) {
    await mkdir(dirname(join(root, to)), { recursive: true });
    git(root, 'mv', from, to);
  }
  await writeFiles(root, staged);
  git(root, 'add', '-A');
  return check(root);
};

const OPTIONS = {
  scopes: [/^(repo|claude|nitpick)$/, /^(parka|uih)(\/[a-z0-9-]+)*$/],
};

const problemsOf = (content: string, name = NAME, existing: string[] = []) =>
  validateDecisionLog(name, content, existing, OPTIONS).join('\n');

const failsWith = (
  content: string,
  expected: string,
  name = NAME,
  existing: string[] = [],
) => expect(problemsOf(content, name, existing)).toContain(expected);

describe('Decision entry rule accepts', () => {
  it('a commit that adds a valid entry', async () => {
    expect(await commitCheck({}, { 'a.ts': 'x', [NAME]: doc() })).toBe(0);
  });

  it('an entry with all optional keys', () => {
    const full = doc(
      {
        ticket: 'ABC-123',
        date: '2026-10-11',
        supersedes: '20261010-090000-none-parka-order-tiles',
        tags: '[ux, "dash-board"]',
        models: '\n  - claude-opus\n  - claude-sonnet',
        inputTokens: '1200',
        outTokens: '300',
        cost: '0.42',
        workTimeInMinutes: '15.5',
        why: '"Total: budget answer first # important"',
      },
      '- Order: hero, limits\n  - Nested detail\n    - Deeper detail\n- Second\n',
    );
    expect(
      validateDecisionLog(
        'decisions/20261011-120000-ABC-123-parka-order-tiles.md',
        full,
        [OTHER],
        OPTIONS,
      ),
    ).toEqual([]);
  });

  it('CRLF entries', () => {
    expect(problemsOf(doc().replaceAll('\n', '\r\n'))).toBe('');
  });

  it('a pure rename next to one new entry', async () => {
    expect(
      await commitCheck(
        { 'old/note.md': doc() },
        { 'decisions/20261011-120100-none-parka-add-other.md': doc() },
        [['old/note.md', NAME]],
      ),
    ).toBe(0);
  });
});

describe('Decision entry rule accepts a commit that only', () => {
  it('edits existing decisions', async () => {
    expect(
      await commitCheck({ [NAME]: doc() }, { [NAME]: doc() + '- More\n' }),
    ).toBe(0);
  });

  it('moves files into decisions', async () => {
    expect(
      await commitCheck({ 'old/note.md': doc() }, {}, [['old/note.md', NAME]]),
    ).toBe(0);
  });
});

describe('Decision entry rule before the commit message exists', () => {
  const preCommit = async (staged: Record<string, string>) => {
    const root = await project(CONFIG);
    await run(['--sync'], root);
    commit(root, 'init');
    await writeFiles(root, staged);
    git(root, 'add', '-A');
    return run(['--pre-commit'], root);
  };

  it('rejects a staged entry with a bad name', async () => {
    const bad = 'decisions/20261011-120000-none-parka-thing-added.md';

    expect(await preCommit({ [bad]: doc() })).toBe(1);
    expect(output()).toContain('put an imperative verb');
  });

  it('accepts a valid staged entry', async () => {
    expect(await preCommit({ 'a.ts': 'x', [NAME]: doc() })).toBe(0);
  });

  it('leaves a missing entry to the commit message check', async () => {
    expect(await preCommit({ 'a.ts': 'x' })).toBe(0);
  });
});

describe('Decision entry rule rejects', () => {
  it('an edited decision next to other changes', async () => {
    expect(
      await commitCheck(
        { [NAME]: doc() },
        { [NAME]: doc() + '- More\n', 'a.ts': 'x' },
      ),
    ).toBe(1);
    expect(output()).toContain('No new "decisions/');
  });

  it('a commit without any entry', async () => {
    expect(await commitCheck({}, { 'a.ts': 'x' })).toBe(1);
    expect(output()).toContain('[decision-log] No new "decisions/');
    expect(output()).toContain('Fix: Add exactly one new file');
  });

  it('a commit that adds more than one entry', async () => {
    expect(
      await commitCheck(
        {},
        {
          [NAME]: doc(),
          [OTHER]: doc({ scope: 'parka/dashboard' }, '- Other\n'),
        },
      ),
    ).toBe(1);
    expect(output()).toContain('Exactly one new "decisions/');
  });

  it('an entry whose ticket and slug are already used', async () => {
    expect(await commitCheck({ [SAME_SLUG]: doc() }, { [NAME]: doc() })).toBe(
      1,
    );
    expect(output()).toContain('already used by decisions/');
  });

  it('a repo that still has a legacy NNNN decision', async () => {
    expect(
      await commitCheck(
        { 'decisions/0001-parka-add-thing.md': doc() },
        { 'a.ts': 'x' },
      ),
    ).toBe(1);
    expect(output()).toContain('name must be "decisions/YYYYMMDD-HHmmss-');
  });

  it('an entry that is created but not staged', async () => {
    const root = await project(CONFIG, { ...MESSAGE, [NAME]: doc() });
    await run(['--sync'], root);

    expect(await check(root)).toBe(1);
    expect(output()).toContain('No new "decisions/');
  });

  it('a __log__ file even when nothing else is committed', async () => {
    expect(await commitCheck({}, { 'apps/a/__log__/note.md': 'note' })).toBe(1);
    expect(output()).toContain('decisions live in "decisions/"');
    expect(output()).not.toContain('No new "decisions/');
  });

  it('a staged entry that breaks the format, naming the file', async () => {
    expect(await commitCheck({}, { [NAME]: doc({ why: 'Short' }) })).toBe(1);
    expect(output()).toContain(
      `[decision-log] ${NAME}: "why" must have 10-200 characters, found 5`,
    );
  });

  it('a new entry in a __log__ directory', async () => {
    expect(
      await commitCheck(
        {},
        {
          'apps/a/__log__/20261011-120000-none-parka-add-thing.md': doc(),
          'a.ts': 'x',
        },
      ),
    ).toBe(1);
    expect(output()).toContain('decisions live in "decisions/"');
    expect(output()).toContain('No new "decisions/');
  });

  it('a misnamed file', () => {
    failsWith(
      doc(),
      'name must be "decisions/YYYYMMDD-HHmmss-',
      'decisions/notes.md',
    );
    failsWith(
      doc(),
      'name must be "decisions/YYYYMMDD-HHmmss-',
      'decisions/0001-parka-add-thing.md',
    );
  });

  it('a datetime that is not real', () => {
    failsWith(
      doc(),
      'datetime must be a real YYYYMMDD-HHmmss, found "20261340-120000"',
      'decisions/20261340-120000-none-parka-add-thing.md',
    );
    failsWith(
      doc(),
      'datetime must be a real YYYYMMDD-HHmmss, found "20261011-250000"',
      'decisions/20261011-250000-none-parka-add-thing.md',
    );
  });

  it('a ticket and slug already used by another decision', () => {
    failsWith(
      doc(),
      `ticket "none" and slug "parka-add-thing" already used by ${SAME_SLUG}`,
      NAME,
      [SAME_SLUG],
    );
  });

  it('a file ticket that differs from the frontmatter', () => {
    failsWith(
      doc({ ticket: 'VYB-1' }),
      'must match frontmatter ticket "VYB-1"',
    );
  });

  it('a slug that is too short or too long', () => {
    failsWith(
      doc({ scope: 'uih' }),
      'slug "uih-add" must have 8-60',
      'decisions/20261011-120000-none-uih-add.md',
    );
    failsWith(
      doc(),
      'must have 8-60 characters',
      `decisions/20261011-120000-none-parka-add-${'long-'.repeat(12)}name.md`,
    );
  });

  it('a slug that ignores scope prefix, verb or object', () => {
    failsWith(
      doc(),
      'must start with the scope prefix "parka-"',
      'decisions/20261011-120000-none-dashboard-add-thing.md',
    );
    failsWith(
      doc(),
      'put an imperative verb',
      'decisions/20261011-120000-none-parka-thing-added.md',
    );
    failsWith(
      doc(),
      'add an object after the verb "add"',
      'decisions/20261011-120000-none-parka-add.md',
    );
  });

  it('a file without frontmatter', () => {
    failsWith('- Add\n', 'must start with a "---" YAML frontmatter');
    failsWith('---\nticket: none\n', 'closed by "---"');
  });

  it('unknown, duplicate and missing keys', () => {
    failsWith(doc({ status: 'done' }), 'unknown key "status"');
    failsWith(
      doc({ why: undefined, ticket: undefined }),
      'missing required key "why"',
    );
    failsWith(doc({ cost: '1\ncost: 2' }), 'duplicate key "cost"');
  });

  it('lists and scalars in the wrong place', () => {
    failsWith(doc({ tags: 'ux' }), '"tags" must be a list');
    failsWith(doc({ ticket: '[a]' }), '"ticket" must be a single value');
    failsWith(doc({ summary: '[a]' }), '"summary" must be a single value');
    failsWith(doc({ tags: '[]' }), '"tags" must not be empty');
  });

  it('unsupported YAML', () => {
    failsWith(doc({ why: 'Total: budget' }), 'unsupported YAML value');
    failsWith(doc({ why: 'Total # budget' }), 'unsupported YAML value');
    failsWith(doc({ why: '{a: b}' }), 'unsupported YAML value');
    failsWith(doc({ why: '"open' }), 'unsupported YAML value');
    failsWith(
      doc({ tags: '\n  - ok\n  - bad: item' }),
      'unsupported YAML value "bad: item"',
    );
    failsWith(doc({ tags: '[a, ]' }), 'unsupported YAML value');
    failsWith(doc({ tags: '[a' }), 'unsupported YAML value');
    failsWith(
      doc({ summary: 'Add the thing to dashboard\n- stray' }),
      'unsupported line "- stray"',
    );
    failsWith(
      doc({ summary: 'Add the thing to dashboard\n  indented: no' }),
      'unsupported line "  indented: no"',
    );
  });

  it('a ticket that is not none or an id', () => {
    failsWith(doc({ ticket: 'fix it' }), '"ticket" must be "none" or an id');
  });

  it('a scope with bad syntax or not on the allowed list', () => {
    failsWith(doc({ scope: undefined }), 'missing required key "scope"');
    failsWith(doc({ scope: 'Parka' }), 'lowercase kebab segments');
    failsWith(doc({ scope: 'parka//x' }), 'lowercase kebab segments');
    failsWith(doc({ scope: 'other' }), '"other" is not allowed');
  });

  it('a summary or why outside the length bounds', () => {
    failsWith(doc({ summary: 'Short' }), '"summary" must have 10-70');
    failsWith(doc({ summary: 'x'.repeat(71) }), '"summary" must have 10-70');
    failsWith(doc({ why: 'Short' }), '"why" must have 10-200');
    failsWith(doc({ why: 'x'.repeat(201) }), '"why" must have 10-200');
  });

  it('a date that is not real', () => {
    failsWith(doc({ date: '11-10-2026' }), '"date" must be a real date');
    failsWith(doc({ date: '2026-02-30' }), '"date" must be a real date');
  });

  it('a supersedes that is not a decision name or does not exist', () => {
    failsWith(doc({ supersedes: '22' }), 'must be a decision name like');
    failsWith(
      doc({ supersedes: '20261010-090000-none-parka-order-tiles' }),
      '20261010-090000-none-parka-order-tiles does not exist in decisions/',
    );
  });

  it('tags and metrics with wrong shape', () => {
    failsWith(doc({ tags: '[Bad_Tag]' }), 'tag "Bad_Tag" must be kebab-case');
    failsWith(doc({ inputTokens: '1.5' }), '"inputTokens" must be');
    failsWith(doc({ cost: 'free' }), '"cost" must be');
  });

  it('a body layout that breaks the list format', () => {
    const head = doc({}, '').replace(/\n$/, '');
    failsWith(head, 'body must have 1-40 bullet lines, found 0');
    failsWith(doc().replace('---\n\n', '---\n'), 'one blank line must follow');
    failsWith(doc({}, '- Add'), 'end with a single newline');
    failsWith(doc({}, '# Heading\n'), 'only "- " list items');
    failsWith(doc({}, '- Add\nprose\n'), 'body line 2: only "- "');
    failsWith(doc({}, '- Add\n\n- More\n'), 'body line 2: only "- "');
    failsWith(doc({}, '- \n'), 'body line 1: only "- "');
    failsWith(doc({}, '- Add\n   - odd\n'), 'body line 2: nest with 2 spaces');
    failsWith(doc({}, '- Add\n    - jump\n'), 'at most one level deeper');
    failsWith(doc({}, '  - start deep\n'), 'body line 1: nest with 2');
    failsWith(doc({}, `- ${'x'.repeat(241)}\n`), 'longer than 240 characters');
    failsWith(doc({}, '- Add\n'.repeat(41)), 'found 41');
  });
});

describe('Decision entry guidance works when', () => {
  const rule = decisionLog(OPTIONS);

  it('the template shown in the fix passes the rule itself', () => {
    const fix = rule.fix ?? '';
    const [name = '', ...rest] = fix
      .slice(fix.indexOf('decisions/2'), fix.indexOf('\nSummary '))
      .split('\n');

    expect(
      validateDecisionLog(
        name,
        `${rest.join('\n')}\n`,
        ['decisions/20261009-093000-none-parka-order-tiles.md'],
        OPTIONS,
      ),
    ).toEqual([]);
  });

  it('the fix lists the allowed scopes', () => {
    expect(rule.fix).toContain(
      `Allowed scopes: ${OPTIONS.scopes.map(String).join(' ')}`,
    );
  });
});

describe('Decision entry template', () => {
  it('lists exactly the verbs the validator allows', async () => {
    const template = await readFile(decisionLogTemplateReference, 'utf8');
    const listed = (/allowed verbs: (.+)\./.exec(template)?.[1] ?? '')
      .split(', ')
      .map((verb) => verb.replaceAll('`', ''));
    const rejection = problemsOf(
      doc(),
      'decisions/20261011-120000-none-parka-thing-added.md',
    );
    const allowed = /imperative verb \(([^)]+)\)/.exec(rejection)?.[1];

    expect(listed.join(', ')).toBe(allowed);
  });
});
