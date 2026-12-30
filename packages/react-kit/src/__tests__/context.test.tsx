import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { context } from '../context.js';
import { typeOnly } from './support.js';

describe('React context factory', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('when the hook state changes, every consumer sees the new value', async () => {
    const [CounterProvider, useCounter] = context('Counter', () => useState(0));
    const Add = () => {
      const [, setCount] = useCounter();
      return <button onClick={() => setCount((n) => n + 1)}>Add</button>;
    };
    const Total = () => <p role="status">{useCounter()[0]}</p>;
    render(
      <CounterProvider>
        <Add />
        <Total />
      </CounterProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByRole('status')).toHaveTextContent('1');
  });

  it('when providers are nested, a consumer reads the nearest one', () => {
    const [NameProvider, useName] = context('Name', (name: string) => name);
    const Consumer = ({ label }: { label: string }) => (
      <output aria-label={label}>{useName()}</output>
    );

    render(
      <NameProvider value="outer">
        <Consumer label="Outside" />
        <NameProvider value="inner">
          <Consumer label="Inside" />
        </NameProvider>
      </NameProvider>,
    );

    expect(screen.getByLabelText('Outside')).toHaveTextContent('outer');
    expect(screen.getByLabelText('Inside')).toHaveTextContent('inner');
  });

  it('when the value prop changes, consumers follow it', () => {
    const [NameProvider, useName] = context('Name', (name: string) => name);
    const Consumer = () => <p role="status">{useName()}</p>;
    const { rerender } = render(
      <NameProvider value="Ada">
        <Consumer />
      </NameProvider>,
    );

    rerender(
      <NameProvider value="Linus">
        <Consumer />
      </NameProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Linus');
  });

  it('when the value is optional and left out, the hook uses its default', () => {
    const [ThemeProvider, useTheme] = context(
      'Theme',
      (theme: string | undefined) => theme ?? 'light',
    );
    const Consumer = () => <p role="status">{useTheme()}</p>;

    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('light');
  });

  it('names the provider and context after the given name', () => {
    const [ThemeProvider, , ThemeContext] = context('Theme', () => 'dark');

    expect(ThemeProvider).toHaveProperty('displayName', 'ThemeProvider');
    expect(ThemeContext.displayName).toBe('ThemeContext');
  });

  it('rejects wrong names and provider values at compile time', () => {
    const useName = (name: string) => name;
    const [NameProvider, useNameContext] = context('Name', useName);

    expectTypeOf(useNameContext).returns.toEqualTypeOf<string>();
    // @ts-expect-error the value prop is required
    typeOnly(() => <NameProvider>child</NameProvider>);
    // @ts-expect-error the value must be a string
    typeOnly(() => <NameProvider value={1}>child</NameProvider>);
    // @ts-expect-error names are PascalCase
    typeOnly(() => context('name', useName));
    // @ts-expect-error the suffix is added by the factory
    typeOnly(() => context('NameProvider', useName));
  });

  it('when the hook takes no argument, it exposes its return value to consumers', () => {
    const useGreeting = () => 'hello';
    const [GreetingProvider, useGreetingContext] = context(
      'Greeting',
      useGreeting,
    );

    const Consumer = () => <p role="status">{useGreetingContext()}</p>;

    render(
      <GreetingProvider>
        <Consumer />
      </GreetingProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('hello');
  });

  it("when the hook takes a value, it passes the provider's value prop through to it", () => {
    const useDouble = (value: number) => value * 2;
    const [DoubleProvider, useDoubleContext] = context('Double', useDouble);

    const Consumer = () => <p role="status">{useDoubleContext()}</p>;

    render(
      <DoubleProvider value={21}>
        <Consumer />
      </DoubleProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('42');
  });

  it('when the consumer hook is used outside of its provider, it throws a descriptive error', () => {
    const useValue = () => 'value';
    const [, useValueContext] = context('Value', useValue);

    const Consumer = () => <p>{useValueContext()}</p>;
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Consumer />)).toThrow(
      'useValueContext must be used within a ValueProvider.',
    );
  });
});
