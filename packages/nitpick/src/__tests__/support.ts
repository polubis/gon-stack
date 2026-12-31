import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, afterEach, beforeEach, vi } from 'vitest';
import type { CheckContext, Config, RuleUnit } from '../config.js';
import { buildDocs } from '../docs.js';
import { run as runNitpick } from '../run.js';

export type Files = Record<string, string | Buffer>;

/**
 * Nitpick run with amend detection off: the outer git process of the test run
 * (a `git commit --amend` hook) must not change what the checks see.
 */
export const run = (argv: string[], projectRoot: string): Promise<number> =>
  runNitpick(argv, projectRoot, { amending: () => Promise.resolve(false) });

const created: string[] = [];
afterAll(async () => {
  await Promise.all(
    created.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

export const tempDir = async (): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), 'nitpick-test-'));
  created.push(dir);
  return dir;
};

export const writeFiles = async (root: string, files: Files) => {
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true });
    await writeFile(join(root, name), content);
  }
};

export const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, stdio: 'ignore' });

export const commit = (root: string, message: string) => {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '--allow-empty', '-m', message);
};

export const initRepo = (root: string) => {
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 't@t.t');
  git(root, 'config', 'user.name', 't');
  git(root, 'config', 'commit.gpgsign', 'false');
};

/** Temporary project with `.nitpick/config.ts`, a git repository by default. */
export const project = async (
  configSource: string,
  files: Files = {},
  { repo = true } = {},
): Promise<string> => {
  const root = await tempDir();
  await writeFiles(root, { '.nitpick/config.ts': configSource, ...files });
  if (repo) initRepo(root);
  return root;
};

/** Project that already ran `--sync`, so only rule problems are left. */
export const syncedProject: typeof project = async (...args) => {
  const root = await project(...args);
  await run(['--sync'], root);
  return root;
};

/** Source module path usable in an import of a generated config. */
export const sourcePath = (...parts: string[]): string =>
  join(import.meta.dirname, '..', ...parts).replaceAll('\\', '/');

export const posixPaths = (lines: string[]): string[] =>
  lines.map((line) => line.replaceAll('\\', '/'));

/** Collects CLI output; rule guidance (`Violated rule`, `Fix`) is kept apart. */
export const captureOutput = () => {
  const errors: string[] = [];
  const guidance: string[] = [];
  beforeEach(() => {
    errors.length = 0;
    guidance.length = 0;
    vi.spyOn(console, 'error').mockImplementation((message: string) => {
      (/^(Violated rule|Fix): /.test(message) ? guidance : errors).push(
        message,
      );
    });
  });
  afterEach(() => vi.restoreAllMocks());
  return {
    errors,
    guidance,
    text: () => [...errors, ...guidance].join('\n'),
  };
};

/** Docs built from a config object, with `.nitpick/` sources on disk. */
export const buildIn = async (value: Config, sources: Files = {}) => {
  const root = await tempDir();
  const configDir = join(root, '.nitpick');
  await mkdir(configDir, { recursive: true });
  await writeFiles(configDir, sources);
  const result = buildDocs(value, configDir, root);
  return {
    ...result,
    keys: [...result.files.keys()].map((key) => key.slice(root.length + 1)),
    read: (...parts: string[]) => result.files.get(join(root, ...parts)),
  };
};

/** Runs one rule check against in-memory files and commit messages. */
export const reportsOf = async (
  rule: RuleUnit,
  {
    sources = {},
    messages = [],
    staged = {},
  }: {
    sources?: Record<string, string>;
    messages?: string[];
    staged?: Record<string, string>;
  },
): Promise<string[]> => {
  const reports: string[] = [];
  const context: CheckContext = {
    files: Object.keys(sources),
    readText: async (file) => ({ ...sources, ...staged })[file] ?? '',
    git: {
      commitMessages: messages,
      stagedAddedFiles: Object.keys(staged),
      stagedFiles: Object.keys(staged),
      lastCommitMessages: async () => [],
    },
    report: (problem) => reports.push(problem),
    meta: { ruleId: 'under-test', projectRoot: '' },
  };
  await rule.run?.(context);
  return reports;
};
