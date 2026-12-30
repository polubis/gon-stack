import { act, renderHook } from '@testing-library/react';
import { atom, map, computed } from '../supa-store.js';
import { typeOnly } from './support.js';

describe('Atom store utility', () => {
  it('when created, it holds the given initial value', () => {
    const $count = atom(0);

    expect($count.get()).toBe(0);
  });

  it('when set, it updates the stored value', () => {
    const $count = atom(0);

    $count.set(5);

    expect($count.get()).toBe(5);
  });

  it('when reset, it restores the initial value after changes', () => {
    const $count = atom(0);

    $count.set(5);
    $count.reset();

    expect($count.get()).toBe(0);
  });

  it('when asked for its initial value, it returns it regardless of later changes', () => {
    const $count = atom(0);

    $count.set(5);

    expect($count.getInitial()).toBe(0);
  });

  it('when used in a component, it reflects updates to the value', () => {
    const $count = atom(0);
    const { result } = renderHook(() => $count.use());

    expect(result.current).toBe(0);

    act(() => {
      $count.set(5);
    });

    expect(result.current).toBe(5);
  });
});

describe('Atom store subscribers', () => {
  it('when reset, a mounted component shows the initial value again', () => {
    const $count = atom(0);
    const { result } = renderHook(() => $count.use());
    act(() => $count.set(5));

    act(() => $count.reset());

    expect(result.current).toBe(0);
  });

  it('when two stores share a shape, they change independently', () => {
    const $first = atom(0);
    const $second = atom(0);

    $first.set(3);

    expect($second.get()).toBe(0);
  });

  it('keeps the value type it was created with', () => {
    const $count = atom(0);

    expectTypeOf($count.get()).toEqualTypeOf<number>();
    // @ts-expect-error count is a number
    typeOnly(() => $count.set('1'));
  });
});

describe('Map store utility', () => {
  type Profile = { name: string; age: number };
  const initial: Profile = { name: '', age: 0 };

  it('when created, it holds the given initial value', () => {
    const $profile = map({ ...initial });

    expect($profile.get()).toEqual(initial);
  });

  it('when a single key is set, it updates just that key', () => {
    const $profile = map({ ...initial });

    $profile.setKey('name', 'Ada');

    expect($profile.get()).toEqual({ name: 'Ada', age: 0 });
  });

  it('when reset, it restores the initial value after changes', () => {
    const $profile = map({ ...initial });

    $profile.setKey('name', 'Ada');
    $profile.reset();

    expect($profile.get()).toEqual(initial);
  });

  it('when asked for its initial value, it returns it regardless of later changes', () => {
    const $profile = map({ ...initial });

    $profile.setKey('name', 'Ada');

    expect($profile.getInitial()).toEqual(initial);
  });

  it("when a key is removed, it clears that key's value", () => {
    const $profile = map<Profile>({ name: 'Ada', age: 30 });

    $profile.removeKey('age');

    expect($profile.get().age).toBeUndefined();
  });

  it('when used in a component, it reflects updates to the value', () => {
    const $profile = map({ ...initial });
    const { result } = renderHook(() => $profile.use());

    expect(result.current).toEqual(initial);

    act(() => {
      $profile.setKey('name', 'Ada');
    });

    expect(result.current).toEqual({ name: 'Ada', age: 0 });
  });
});

describe('Map store subscribers', () => {
  it('when a key is removed, a mounted component sees it gone', () => {
    const $profile = map<{ name: string; age?: number }>({
      name: 'Ada',
      age: 30,
    });
    const { result } = renderHook(() => $profile.use());

    act(() => $profile.removeKey('age'));

    expect(result.current.age).toBeUndefined();
    expect(result.current.name).toBe('Ada');
  });

  it('when reset after a removal, the key comes back', () => {
    const $profile = map<{ age?: number }>({ age: 30 });
    $profile.removeKey('age');

    $profile.reset();

    expect($profile.get()).toEqual({ age: 30 });
  });

  it('rejects unknown keys at compile time', () => {
    const $profile = map({ name: 'Ada' });

    // @ts-expect-error unknown key
    typeOnly(() => $profile.removeKey('age'));
    // @ts-expect-error name is a string
    typeOnly(() => $profile.setKey('name', 1));
  });
});

describe('Computed store utility', () => {
  it('when derived from a single store, it updates whenever the source changes', () => {
    const $count = atom(2);
    const $doubled = computed($count, (count) => count * 2);

    const { result } = renderHook(() => $doubled.use());

    expect(result.current).toBe(4);

    act(() => {
      $count.set(3);
    });

    expect(result.current).toBe(6);
  });

  it('when derived from multiple stores, it updates whenever any source changes', () => {
    const $first = atom('John');
    const $last = atom('Doe');
    const $fullName = computed(
      [$first, $last],
      (first, last) => `${first} ${last}`,
    );

    const { result } = renderHook(() => $fullName.use());

    expect(result.current).toBe('John Doe');

    act(() => {
      $last.set('Smith');
    });

    expect(result.current).toBe('John Smith');
  });

  it('when read without a subscriber, it reflects the latest sources', () => {
    const $count = atom(2);
    const $doubled = computed($count, (count) => count * 2);

    $count.set(10);

    expect($doubled.get()).toBe(20);
  });

  it('when derived from another derived value, it follows the source', () => {
    const $count = atom(2);
    const $doubled = computed($count, (count) => count * 2);
    const $label = computed($doubled, (doubled) => `total ${doubled}`);
    const { result } = renderHook(() => $label.use());

    act(() => $count.set(5));

    expect(result.current).toBe('total 10');
  });

  it('cannot be written', () => {
    const $doubled = computed(atom(2), (count) => count * 2);

    expectTypeOf($doubled.get()).toEqualTypeOf<number>();
    // @ts-expect-error computed stores are read-only
    typeOnly(() => $doubled.set(1));
  });
});
