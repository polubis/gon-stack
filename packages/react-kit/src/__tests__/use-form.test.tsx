import { act, renderHook, waitFor } from '@testing-library/react';
import { useForm, FormError } from '../use-form.js';
import type { FormState, SubmitResult } from '../use-form.js';
import { deferred, typeOnly } from './support.js';

type LoginValues = {
  email: string;
  password: string;
};

const INITIAL: LoginValues = { email: '', password: '' };

describe('Form utility', () => {
  it('when mounted, it starts with the initial field values', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {},
      }),
    );

    expect(result.current.values).toEqual(INITIAL);
    expect(result.current.state).toEqual({ is: 'idle' });
  });

  it('when a field is updated, it reflects the new value', () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {},
      }),
    );

    act(() => {
      result.current.set('email', 'user@example.com');
    });

    expect(result.current.values).toEqual({
      email: 'user@example.com',
      password: '',
    });
  });

  it('when the form is reset, it restores the initial field values', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {},
      }),
    );

    act(() => {
      result.current.set('email', 'user@example.com');
    });

    await act(async () => {
      await result.current.submit();
    });

    act(() => {
      result.current.reset();
    });

    expect(result.current.values).toEqual(INITIAL);
    expect(result.current.state).toEqual({ is: 'idle' });
  });

  it('when submission succeeds, it passes the current field values to the handler', async () => {
    const onSubmit = vi.fn(async () => {});

    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit,
      }),
    );

    act(() => {
      result.current.set('email', 'user@example.com');
      result.current.set('password', 'secret');
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'secret',
    });
    expect(result.current.state).toEqual({ is: 'ok' });
  });

  it('works while submission is in progress', async () => {
    const { promise, resolve } = deferred<void>();
    const onSubmit = vi.fn(async () => promise);

    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit,
      }),
    );

    act(() => {
      void result.current.submit();
    });

    expect(result.current.state).toEqual({ is: 'busy' });

    await act(async () => {
      resolve();
      await promise;
    });

    await waitFor(() => {
      expect(result.current.state).toEqual({ is: 'ok' });
    });
  });

  it('when submission fails, it surfaces the error', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {
          throw new Error('Invalid credentials');
        },
      }),
    );

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.state.is).toBe('fail');
    if (result.current.state.is === 'fail') {
      expect(result.current.state.error).toBeInstanceOf(FormError);
      expect(result.current.state.error.message).toBe('Invalid credentials');
    }
  });

  it('when submissions overlap, it keeps only the latest outcome', async () => {
    const first = deferred<void>();
    const second = deferred<void>();
    let calls = 0;
    const onSubmit = vi.fn(async () => {
      calls += 1;
      return calls === 1 ? first.promise : second.promise;
    });

    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit,
      }),
    );

    await act(async () => {
      const firstSubmit = result.current.submit();
      const secondSubmit = result.current.submit();

      second.resolve();
      await secondSubmit;

      first.reject(new Error('First failed'));
      await firstSubmit;
    });

    expect(result.current.state).toEqual({ is: 'ok' });
  });

  it('when the latest overlapping submission fails, an earlier success does not hide it', async () => {
    const first = deferred<void>();
    const second = deferred<void>();
    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { result } = renderHook(() =>
      useForm({ initialValues: INITIAL, onSubmit }),
    );

    await act(async () => {
      const firstSubmit = result.current.submit();
      const secondSubmit = result.current.submit();

      second.reject(new Error('Second failed'));
      await secondSubmit;

      first.resolve();
      await firstSubmit;
    });

    expect(result.current.state).toMatchObject({
      is: 'fail',
      error: { message: 'Second failed' },
    });
  });

  it('when submission completes, it reports success', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {},
      }),
    );

    let submitResult!: SubmitResult;
    await act(async () => {
      submitResult = await result.current.submit();
    });

    expect(submitResult).toEqual({ is: 'ok' });
    expect(result.current.state).toEqual({ is: 'ok' });
  });
});

describe('Form retry', () => {
  it('when submission fails, the typed values stay', async () => {
    const { result } = renderHook(() =>
      useForm({
        initialValues: INITIAL,
        onSubmit: async () => {
          throw new Error('Invalid credentials');
        },
      }),
    );
    act(() => result.current.set('email', 'user@example.com'));

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.values.email).toBe('user@example.com');
  });

  it('when the user retries after a failure, the error gives way to success', async () => {
    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(undefined);
    const { result } = renderHook(() =>
      useForm({ initialValues: INITIAL, onSubmit }),
    );
    await act(async () => {
      await result.current.submit();
    });

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.state).toEqual({ is: 'ok' });
  });

  it('when the initial values prop changes, reset returns to the first ones', () => {
    const { result, rerender } = renderHook(
      (email: string) =>
        useForm({
          initialValues: { ...INITIAL, email },
          onSubmit: () => {},
        }),
      { initialProps: 'first@example.com' },
    );
    rerender('second@example.com');

    act(() => result.current.reset());

    expect(result.current.values.email).toBe('first@example.com');
  });

  it('when the handler is synchronous, submission succeeds', async () => {
    const { result } = renderHook(() =>
      useForm({ initialValues: INITIAL, onSubmit: () => {} }),
    );

    await act(async () => {
      await result.current.submit();
    });

    expect(result.current.state).toEqual({ is: 'ok' });
  });
});

describe('Form types', () => {
  it('ties field names and values to the initial values', () => {
    const { result } = renderHook(() =>
      useForm({ initialValues: INITIAL, onSubmit: () => {} }),
    );

    expectTypeOf(result.current.values).toEqualTypeOf<LoginValues>();
    expectTypeOf(result.current.state).toEqualTypeOf<FormState>();
    // @ts-expect-error unknown field
    typeOnly(() => result.current.set('name', 'Ada'));
    // @ts-expect-error email is a string
    typeOnly(() => result.current.set('email', 1));
  });
});

describe('Form error normalization', () => {
  it('when given an Error, it keeps its message', () => {
    const original = new Error('boom');
    const formError = FormError.from(original);

    expect(formError).toBeInstanceOf(FormError);
    expect(formError.message).toBe('boom');
    expect(formError.cause).toBe(original);
  });

  it('when given an already-wrapped error, it returns it unchanged', () => {
    const formError = FormError.from(new Error('boom'));

    expect(FormError.from(formError)).toBe(formError);
  });

  it('when given a non-error value, it uses a generic message', () => {
    const formError = FormError.from('just a string');

    expect(formError.message).toBe('Unknown error');
    expect(formError.cause).toBe('just a string');
  });
});
