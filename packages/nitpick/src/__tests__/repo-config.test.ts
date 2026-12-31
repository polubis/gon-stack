import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { config } from '../config.js';
import type { Config } from '../config.js';
import { buildDocs } from '../docs.js';
import { posixPaths, tempDir } from './support.js';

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

  it('renders worker with frontmatter', async () => {
    const worker = (await built()).read('.claude', 'agents', 'worker.md');
    expect(worker).toContain('name: worker');
    expect(worker).not.toContain('coord');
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

  it('has agents clean temporary files once, never from batch workers', async () => {
    const { read } = await built();
    expect(read('.claude', 'rules', 'way-of-work.md')).toContain(
      'run `pnpm clean:tmp` once, before any parallel work',
    );
    expect(read('.claude', 'agents', 'factory.md')).toContain(
      'Never `pnpm clean:tmp`',
    );
  });

  it('rejects a ref typo to a peer agent at compile time', () => {
    config({
      rules: { g: { r: { doc: 'r' } } },
      agents: {
        worker: { doc: 'w' },
        doctor: {
          // @ts-expect-error unknown agent id
          doc: ({ ref }) => ref('wroker'),
        },
      },
    });
  });
});
