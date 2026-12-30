// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, db, type Row } from './fake-db';

vi.mock('@/shared/data-sources/supabase-server', async () => {
  const { supabaseServerMock } = await import('./fake-db');
  return supabaseServerMock;
});

const { listSuggestions } = await import('../list-suggestions');
const { recordSuggestionUse } = await import('../record-suggestion-use');
const { renameSuggestion } = await import('../rename-suggestion');
const { deleteSuggestion } = await import('../delete-suggestion');

const value = (name: string, use_count = 1, over: Row = {}): Row => ({
  field: 'merchant',
  value: name,
  value_key: name.toLowerCase(),
  use_count,
  last_used: null,
  ...over,
});

const names = () => db.rows('field_suggestions').map((s) => s.value);

beforeEach(() => db.reset());

describe('remembered field values', () => {
  it('lists the most used first, then the most recent', async () => {
    db.seed(
      'field_suggestions',
      value('Rare'),
      value('Old', 5, { last_used: '2026-01-01' }),
      value('Recent', 5, { last_used: '2026-10-01' }),
    );

    const response = await call<{ data: { value: string }[] }>(listSuggestions);

    expect(response.data.map((s) => s.value)).toEqual([
      'Recent',
      'Old',
      'Rare',
    ]);
  });

  it('records a use of the trimmed value', async () => {
    const used: unknown[] = [];
    db.rpcs.record_field_use = (args) => {
      used.push(args);
      return null;
    };

    const response = await call(recordSuggestionUse, {
      field: 'merchant',
      value: '  Lidl ',
    });

    expect(response).toEqual({ code: 200, ok: true });
    expect(used).toEqual([{ p_field: 'merchant', p_value: 'Lidl' }]);
  });

  it.each([
    ['a blank value', { field: 'merchant', value: ' ' }],
    ['an unknown field', { field: 'note', value: 'Lidl' }],
  ])('refuses %s', async (_label, input) => {
    expect(await call(recordSuggestionUse, input)).toMatchObject({
      code: 400,
    });
  });

  it('renames a value found whatever its letter case', async () => {
    db.seed('field_suggestions', value('Lidl', 3));

    const response = await call(renameSuggestion, {
      field: 'merchant',
      value: ' LIDL ',
      newValue: 'Lidl Plus',
    });

    expect(response).toMatchObject({ code: 200 });
    expect(db.rows('field_suggestions')[0]).toMatchObject({
      value: 'Lidl Plus',
      use_count: 3,
    });
  });

  it('answers conflict when the new name is taken', async () => {
    db.fail('field_suggestions', '23505');

    const response = await call(renameSuggestion, {
      field: 'merchant',
      value: 'Lidl',
      newValue: 'Aldi',
    });

    expect(response).toMatchObject({
      code: 409,
      message: 'Value already exists',
    });
  });

  it('forgets a value of one field only', async () => {
    db.seed(
      'field_suggestions',
      value('Karta'),
      value('Karta', 1, { field: 'paymentMethod' }),
    );

    await call(deleteSuggestion, { field: 'merchant', value: 'karta' });

    expect(db.rows('field_suggestions')).toHaveLength(1);
    expect(db.rows('field_suggestions')[0]!.field).toBe('paymentMethod');
  });

  it.each([
    [
      'rename',
      () =>
        call(renameSuggestion, {
          field: 'merchant',
          value: 'Aldi',
          newValue: 'Netto',
        }),
    ],
    [
      'removal',
      () => call(deleteSuggestion, { field: 'merchant', value: 'Aldi' }),
    ],
  ])('answers not found for a %s of an unknown value', async (_label, run) => {
    db.seed('field_suggestions', value('Lidl'));

    expect(await run()).toMatchObject({ code: 404 });
    expect(names()).toEqual(['Lidl']);
  });
});
