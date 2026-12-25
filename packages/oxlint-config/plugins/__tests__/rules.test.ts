import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Black box: the real `oxlint` binary loading the plugin, on a throwaway project.
const PLUGIN = fileURLToPath(new URL('../repo.ts', import.meta.url));
const OXLINT = join(
  dirname(
    fileURLToPath(import.meta.resolve('oxlint/package.json', import.meta.url)),
  ),
  'bin/oxlint',
);

let root: string;

const write = (file: string, content: string) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
};

const messages = (rule: string, code: string): string[] => {
  write('src/subject.ts', code);
  write(
    '.oxlintrc.json',
    JSON.stringify({
      categories: { correctness: 'off' },
      jsPlugins: [PLUGIN],
      rules: { [rule]: 'error' },
    }),
  );
  let output: string;
  try {
    output = execFileSync(
      process.execPath,
      [OXLINT, '--format=json', 'src/subject.ts'],
      { cwd: root, encoding: 'utf8' },
    );
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }
  const report = JSON.parse(output) as { diagnostics: { message: string }[] };
  return report.diagnostics.map((diagnostic) => diagnostic.message);
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'oxlint-repo-rules-'));
  write(
    'turbo.json',
    JSON.stringify({
      globalEnv: ['CI', 'APP_*'],
      tasks: {
        build: { env: ['GITHUB_SHA'] },
        deploy: { passThroughEnv: ['CLOUDFLARE_API_TOKEN'] },
      },
    }),
  );
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('repo/no-undeclared-env-vars', () => {
  const rule = 'repo/no-undeclared-env-vars';

  it('reports a variable missing from turbo.json', () => {
    expect(messages(rule, 'export const a = process.env.SECRET;')).toEqual([
      'SECRET is not declared in turbo.json (env or globalEnv).',
    ]);
  });

  it('reports import.meta.env, bracket and destructured reads', () => {
    const found = messages(
      rule,
      `export const a = import.meta.env.ONE;
export const b = process.env['TWO'];
export const { THREE } = process.env;`,
    );

    expect(found).toHaveLength(3);
  });

  it('accepts declared, wildcard, framework and bundler variables', () => {
    const found = messages(
      rule,
      `export const a = [
  process.env.CI,
  process.env.APP_NAME,
  process.env.GITHUB_SHA,
  process.env.CLOUDFLARE_API_TOKEN,
  process.env.NODE_ENV,
  import.meta.env.MODE,
  import.meta.env.PUBLIC_URL,
];`,
    );

    expect(found).toEqual([]);
  });
});

describe('repo/no-test-id-locator', () => {
  const rule = 'repo/no-test-id-locator';

  it('reports getByTestId', () => {
    expect(
      messages(rule, "export const a = (page: any) => page.getByTestId('x');"),
    ).toEqual(['Use getByE2e / getByE2ePrefix from the e2e context.']);
  });

  it('accepts the type-safe e2e fixtures', () => {
    expect(
      messages(
        rule,
        "export const a = (getByE2e: (id: string) => void) => getByE2e('x');",
      ),
    ).toEqual([]);
  });
});
