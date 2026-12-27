import { describe, expect, it } from 'vitest';
import { supabaseErrorMapping } from '../rules/supabase-error-mapping.js';
import { run } from '../run.js';
import {
  captureOutput,
  reportsOf,
  sourcePath,
  syncedProject,
} from './support.js';

const FILE = 'apps/x/src/server/a.ts';
const MESSAGE =
  'raw InternalServer(error) hides the error class, use fromSupabaseError(error)';
const problemsIn = (source: string) =>
  reportsOf(supabaseErrorMapping, { sources: { [FILE]: source } });

const { errors } = captureOutput();

describe('Supabase error rule rejects', () => {
  it.each([
    'throw new InternalServer(error);',
    'throw new InternalServer(itemsError);',
    'throw new InternalServer(expenses.error);',
    'throw new InternalServer( removed.error );',
  ])('%s', async (source) => {
    expect(await problemsIn(`ok\n${source}`)).toEqual([
      `${FILE}:2: ${MESSAGE}`,
    ]);
  });

  it('every occurrence with its own line, also when split over lines', async () => {
    const source = [
      'throw new InternalServer(error);',
      '',
      'throw new InternalServer(',
      '  removed.error',
      ');',
    ].join('\n');

    expect(await problemsIn(source)).toEqual([
      `${FILE}:1: ${MESSAGE}`,
      `${FILE}:3: ${MESSAGE}`,
    ]);
  });
});

describe('Supabase error rule accepts', () => {
  it.each([
    'throw fromSupabaseError(error);',
    "throw new InternalServer(error, 'Receipt analysis failed');",
    "throw new InternalServer(new Error('Unsupported image type'));",
    'throw new Conflict(error, "x");',
  ])('%s', async (source) => {
    expect(await problemsIn(source)).toEqual([]);
  });
});

describe('Supabase error rule scope works when', () => {
  const RAW = 'throw new InternalServer(error);';
  const source = `import { supabaseErrorMapping } from '${sourcePath('rules', 'supabase-error-mapping.ts')}';
    export default { rules: { g: { 'supabase-error-mapping': supabaseErrorMapping } } };`;

  it('only server code is checked, not the adapter, core or tests', async () => {
    const root = await syncedProject(source, {
      'apps/x/src/server/application/use.ts': RAW,
      'apps/x/src/server/application/adapter/supabase.ts': RAW,
      'apps/x/src/server/application/core/errors.ts': RAW,
      'apps/x/src/server/__tests__/a.ts': RAW,
      'apps/x/src/server/__e2e__/b.ts': RAW,
      'apps/x/src/modules/c.ts': RAW,
    });

    expect(await run(['--check'], root)).toBe(1);

    expect(errors).toEqual([
      `[supabase-error-mapping] apps/x/src/server/application/use.ts:1: ${MESSAGE}`,
    ]);
  });
});
