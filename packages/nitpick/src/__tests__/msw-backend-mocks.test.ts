import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { mswBackendMocks } from '../rules/msw-backend-mocks.js';
import { run } from '../run.js';
import {
  captureOutput,
  reportsOf,
  sourcePath,
  syncedProject,
} from './support.js';

const FILE = 'apps/x/src/a.test.tsx';
const problemsIn = (source: string) =>
  reportsOf(mswBackendMocks, { sources: { [FILE]: source } });

const { errors } = captureOutput();

describe('Msw rule rejects', () => {
  it.each([
    "vi.stubGlobal('fetch', fetchMock);",
    'vi.stubGlobal(\n  "fetch",\n  vi.fn(),\n);',
    'globalThis.fetch = vi.fn();',
    'global.fetch = mock;',
    'window.fetch = mock;',
    'self.fetch  =mock;',
    "vi.spyOn(globalThis, 'fetch');",
    'vi.spyOn( window , "fetch" );',
  ])('fetch replaced by %s', async (source) => {
    expect(await problemsIn(`ok\n${source}`)).toEqual([
      `${FILE}:2: backend mocked by replacing fetch, use msw (setupServer + http handlers)`,
    ]);
  });

  it.each([
    "server.listen({ onUnhandledRequest: 'error' });",
    'server.listen({ onUnhandledRequest(request, print) {} });',
  ])('msw 2 option that msw 3 ignores: %s', async (source) => {
    expect(await problemsIn(`ok\n${source}`)).toEqual([
      `${FILE}:2: msw 3 ignores onUnhandledRequest, use onUnhandledFrame`,
    ]);
  });

  it('every occurrence with its own line', async () => {
    expect(
      await problemsIn("vi.stubGlobal('fetch', a);\n\nglobal.fetch = b;"),
    ).toHaveLength(2);
  });
});

describe('Msw rule accepts', () => {
  it.each([
    "vi.stubGlobal('location', { href: '/' });",
    "vi.stubGlobal('Notification', Fake);",
    "vi.stubGlobal('IntersectionObserver', Fake);",
    "vi.spyOn(window, 'open');",
    'if (globalThis.fetch === undefined) {}',
    "const server = setupServer(http.get('/api/x', () => HttpResponse.json({})));",
    "server.listen({ onUnhandledFrame: 'error' });",
  ])('%s', async (source) => {
    expect(await problemsIn(source)).toEqual([]);
  });
});

describe('Msw rule scope works when', () => {
  const MOCK = 'global.fetch = mock;';
  const source = `import { mswBackendMocks } from '${sourcePath('rules', 'msw-backend-mocks.ts')}';
    export default { rules: { g: { 'msw-backend-mocks': mswBackendMocks } } };`;

  it('only unit tests of apps are checked, never e2e or product code', async () => {
    const root = await syncedProject(source, {
      'apps/x/src/a.test.ts': MOCK,
      'apps/x/src/m/__tests__/helper.ts': MOCK,
      'apps/x/src/m/__e2e__/b.test.ts': MOCK,
      'apps/x/src/product.ts': MOCK,
      'packages/p/src/c.test.ts': MOCK,
    });

    expect(await run(['--check'], root)).toBe(1);

    expect(errors.map((error) => error.split(':')[0])).toEqual([
      '[msw-backend-mocks] apps/x/src/a.test.ts',
      '[msw-backend-mocks] apps/x/src/m/__tests__/helper.ts',
    ]);
  });
});

describe('Msw rule guidance works when', () => {
  it('the instruction file tells to use msw', async () => {
    const { doc } = mswBackendMocks;
    if (typeof doc !== 'object') throw new Error('expected file');

    expect(await readFile(doc.file, 'utf8')).toContain('msw');
  });

  it('the fix shows an msw server', () => {
    expect(mswBackendMocks.fix).toContain('setupServer');
  });

  it('the fix and the instruction file use the msw 3 option', async () => {
    const { doc, fix } = mswBackendMocks;
    if (typeof doc !== 'object') throw new Error('expected file');

    expect(fix).toContain("onUnhandledFrame: 'error'");
    expect(await readFile(doc.file, 'utf8')).toContain(
      "onUnhandledFrame: 'error'",
    );
  });
});
