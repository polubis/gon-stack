import { cn } from '../cn.js';

describe('Class name merge utility', () => {
  it('when given plain strings, it joins them with a space', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('when given no classes, it returns an empty string', () => {
    expect(cn()).toBe('');
  });

  it('when given falsy values, it ignores them', () => {
    expect(cn('foo', false, undefined, null, '', 'bar')).toBe('foo bar');
  });

  it('when given an object of conditional classes, it includes only the truthy keys', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz');
  });

  it('when given nested arrays of classes, it flattens them into a single string', () => {
    expect(cn('foo', ['bar', ['baz']])).toBe('foo bar baz');
  });

  it('when given conflicting Tailwind utility classes, it keeps only the last one', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
  });
});

describe('Class name overrides', () => {
  it('when a caller adds a class, it beats the component default', () => {
    const className = 'bg-blue-500';

    const merged = cn('rounded bg-red-500', className);

    expect(merged).toBe('rounded bg-blue-500');
  });

  it('when a shorthand follows a single side, it replaces the side', () => {
    expect(cn('pl-2', 'p-4')).toBe('p-4');
  });

  it('when a single side follows a shorthand, it keeps both', () => {
    expect(cn('p-4', 'pl-2')).toBe('p-4 pl-2');
  });

  it('when classes differ only by variant, it keeps both', () => {
    expect(cn('p-2', 'hover:p-4', 'dark:p-6')).toBe('p-2 hover:p-4 dark:p-6');
  });
});
