import { describe, expect, it } from 'vitest';
import { toCategory } from '../integration/mappers';

const DTO = { id: 'c-1', name: 'Food', icon: 'cart', color: '#fff' };

describe('a category from the server', () => {
  it('keeps its fields', () => {
    expect(toCategory(DTO)).toEqual(DTO);
  });

  it.each(['rocket', '', 'CART'])(
    'gets the fallback icon instead of unknown "%s"',
    (icon) => {
      expect(toCategory({ ...DTO, icon }).icon).toBe('sparkles');
    },
  );
});
