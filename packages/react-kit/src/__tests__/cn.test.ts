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
