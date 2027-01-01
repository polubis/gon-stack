import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, matchesGlob, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { config } from '../config.js';
import type { Config, RuleUnit } from '../config.js';
import { buildDocs } from '../docs.js';
import { posixPaths, reportsOf, tempDir, writeFiles } from './support.js';

const configDir = join(import.meta.dirname, '..', '..', '..', '..', '.nitpick');
const { default: repo } = (await import(
  pathToFileURL(join(configDir, 'config.ts')).href
)) as { default: Config };

describe('Repo config works when', () => {
  const built = async () => {
    const root = await tempDir();
    const docs = buildDocs(repo, configDir, root);
    return {
      ...docs,
      root,
      read: (...path: string[]) => docs.files.get(join(root, ...path)) ?? '',
    };
  };

  it('builds without verification problems', async () => {
    expect((await built()).problems).toEqual([]);
  });

  it('loads only git, way of work and security rules for every path', async () => {
    const { files, root } = await built();
    const rules = posixPaths([...files.keys()])
      .map((path) => path.slice(root.length + 1))
      .filter((path) => path.startsWith('.claude/rules/'));

    expect(
      rules
        .filter(
          (path) =>
            !String(files.get(join(root, path))).startsWith('---\npaths:'),
        )
        .sort(),
    ).toEqual(
      ['decision-log', 'git', 'rich-commit', 'security', 'way-of-work'].map(
        (id) => `.claude/rules/${id}.md`,
      ),
    );
  });

  it('picks the rules of the touched paths', async () => {
    const { files, root } = await built();
    await writeFiles(
      root,
      Object.fromEntries(
        [...files]
          .filter(([path]) => posixPaths([path])[0]!.includes('/rules/'))
          .map(([path, text]) => [path.slice(root.length + 1), String(text)]),
      ),
    );
    const script = join(configDir, '..', 'scripts', 'rules-for.mjs');
    const rulesFor = (path: string) =>
      execFileSync(process.execPath, [script, path], {
        cwd: root,
        encoding: 'utf8',
      });

    const style = rulesFor('apps/parka/src/shared/ui/button.tsx');
    expect(style).toContain('styling.md');
    expect(style).not.toContain('supabase');
    const server = rulesFor('apps/parka/src/server/application/run.ts');
    expect(server).toContain('supabase-error-mapping.md');
    expect(server).not.toContain('styling.md');
    const e2e = rulesFor('apps/parka/src/__e2e__/login.spec.ts');
    expect(e2e).toContain('e2e-testing.md');
    expect(e2e).not.toContain('unit-testing.md');
  });

  it('has factory read only the rules selected by path', async () => {
    const { read } = await built();

    expect(read('.claude', 'agents', 'factory.md')).toContain(
      'node scripts/rules-for.mjs',
    );
  });

  it('starts new worktrees from the current branch commit', async () => {
    const settings = (await built()).read('.claude', 'settings.json');
    expect(JSON.parse(String(settings)).worktree).toEqual({ baseRef: 'head' });
  });

  it('every link between generated docs leads to a generated file', async () => {
    const { files, root } = await built();
    const paths = posixPaths([...files.keys()]).map((path) =>
      path.slice(root.length + 1),
    );

    const broken = [...files.values()].flatMap((content, index) => {
      const from = paths[index] as string;
      return [...String(content).matchAll(/\]\(([^)\s#:]+\.md)\)/g)]
        .map(([, to]) => posix.join(posix.dirname(from), to as string))
        .filter((to) => to.startsWith('.claude/') && !paths.includes(to))
        .map((to) => `${from} -> ${to}`);
    });

    expect(broken).toEqual([]);
  });

  it('takes every app as a decision scope and lists it in the template', async () => {
    const apps = readdirSync(join(configDir, '..', 'apps'), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const template = String(
      (await built()).read('.claude', 'references', 'decision-log-template.md'),
    );
    const listed = [...template.matchAll(/`\/(\^.+?\$)\/`/g)].map(
      ([, source]) => new RegExp(source!),
    );

    expect(apps).not.toEqual([]);
    for (const scope of [...apps, 'repo', 'claude', 'nitpick', 'uih']) {
      const name = `decisions/20261011-120000-none-${scope}-add-thing.md`;
      const entry = `---\nticket: none\nscope: ${scope}\nsummary: Add a small thing\nwhy: Every app needs a scope\n---\n\n- x\n`;
      expect(
        await reportsOf(repo.rules.git!['decision-log']! as RuleUnit, {
          staged: { [name]: entry },
        }),
      ).toEqual([]);
      expect(listed.some((pattern) => pattern.test(scope))).toBe(true);
    }
  });

  it('reruns the package tests when a file they read outside it changes', () => {
    const root = join(configDir, '..');
    const { tasks } = JSON.parse(
      readFileSync(join(root, 'turbo.json'), 'utf8'),
    ) as { tasks: Record<string, { inputs: string[] }> };
    const covered = tasks['@repo/nitpick#test']!.inputs.map((input) =>
      input.replace('$TURBO_ROOT$/', ''),
    );

    for (const file of [
      '.nitpick/config.ts',
      '.nitpick/skills/evidence/labels.mjs',
      'apps/parka/package.json',
      'scripts/clean-tmp.mjs',
      'scripts/agent-times.mjs',
      'scripts/rules-for.mjs',
      '.husky/pre-commit',
    ])
      expect(
        covered.some((glob) => matchesGlob(file, glob)),
        file,
      ).toBe(true);
  });

  it('generates factory as the only agent, with frontmatter', async () => {
    const { files, root, read } = await built();
    const agents = posixPaths([...files.keys()])
      .map((path) => path.slice(root.length + 1))
      .filter((path) => path.startsWith('.claude/agents/'));

    expect(agents).toEqual(['.claude/agents/factory.md']);
    expect(read('.claude', 'agents', 'factory.md')).toContain('name: factory');
  });

  it('numbers the factory steps in order and points only at existing ones', async () => {
    const factory = String(
      (await built()).read('.claude', 'agents', 'factory.md'),
    );
    const steps = [...factory.matchAll(/^### (\d+)\./gm)].map(([, n]) => +n!);
    const mentioned = [...factory.matchAll(/\(step (\d+)\)/g)].map(
      ([, n]) => +n!,
    );
    expect(steps).toEqual(steps.map((_, index) => index + 1));
    expect(steps).toEqual(expect.arrayContaining(mentioned));
  });

  it('tells both factory modes to keep scratch off /tmp and remove it', async () => {
    const factory = String(
      (await built()).read('.claude', 'agents', 'factory.md'),
    );
    expect(factory).toContain('~/.cache/factory-scratch/');
    expect(factory).toContain('Follow ONLY Statuses, Scratch data and Batch');
    expect(factory.match(/own scratch directory/g)).toHaveLength(2);
  });

  it('has batch workers share a lock for database work and full test runs', async () => {
    const factory = String(
      (await built()).read('.claude', 'agents', 'factory.md'),
    );
    const lock = (name: string) =>
      factory.split('\n').find((line) => line.startsWith(`- **${name} lock**`));

    expect(lock('Worktree')).toContain('--git-dir)/factory-worktree.lock');
    expect(lock('Worktree')).toContain('Playwright without a database');
    expect(lock('Shared')).toContain('--git-common-dir)/factory-machine.lock');
    expect(lock('Shared')).toContain('only around database work');
    expect(lock('Shared')).toContain('real-backend E2E');
    expect(lock('Shared')).toContain('full test runs');
    expect(factory).toContain('run Playwright with `--workers=2`');
    expect(lock('Worktree')).toContain('`git commit`');
    expect(lock('Shared')).toContain('Never around `git commit`');
  });

  it('caps parallel factory workers and gives each own scratch directory', async () => {
    const factory = String(
      (await built()).read('.claude', 'agents', 'factory.md'),
    );

    expect(factory).toContain('at most 2-3 workers at once on a 4-core');
    expect(factory).toContain(
      'all workers of one session share that scratchpad',
    );
  });

  it('keeps test-only variables out of workflow-level CI env', async () => {
    const { read } = await built();

    expect(read('.claude', 'rules', 'testing.md')).toContain(
      'never the workflow-level `env`',
    );
  });

  it('has a new worktree set up before any work', async () => {
    const { read } = await built();
    const factory = String(read('.claude', 'agents', 'factory.md'));

    expect(factory).toContain(
      'First step, before reading any task, rule or skill: `pnpm worktree:setup`',
    );
    expect(factory.indexOf('pnpm worktree:setup')).toBeLessThan(
      factory.indexOf('### Per task'),
    );
    expect(read('.claude', 'rules', 'way-of-work.md')).toContain(
      'run `pnpm worktree:setup` before any work',
    );
  });

  it('has agents clean temporary files once, never from batch workers', async () => {
    const { read } = await built();
    expect(read('.claude', 'rules', 'way-of-work.md')).toContain(
      'run `pnpm clean:tmp` once, before any parallel work',
    );
    expect(read('.claude', 'agents', 'factory.md')).toContain(
      'Never `pnpm clean:tmp`',
    );
  });

  it('has factory take agent times from session logs, not by hand', async () => {
    const { read } = await built();
    expect(read('.claude', 'agents', 'factory.md')).toContain(
      'pnpm agent:times',
    );
  });

  it('rejects a ref typo to a peer agent at compile time', () => {
    config({
      rules: { g: { r: { doc: 'r' } } },
      agents: {
        builder: { doc: 'b' },
        reviewer: {
          // @ts-expect-error unknown agent id
          doc: ({ ref }) => ref('biulder'),
        },
      },
    });
  });
});
