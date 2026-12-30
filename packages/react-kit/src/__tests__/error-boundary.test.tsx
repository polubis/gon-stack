import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../error-boundary.js';

const Bomb = ({ throws }: { throws: boolean }) => {
  if (throws) throw new Error('boom');
  return <p role="status">ok</p>;
};

describe('Error boundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('when children render fine, it shows them instead of the fallback', () => {
    render(
      <ErrorBoundary fallback={<p role="alert">fallback</p>}>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('ok');
  });

  it('when a child throws, it shows the fallback and reports the error', () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} onError={onError}>
        <Bomb throws={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('fallback');
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ message: 'boom' }),
      expect.objectContaining({
        componentStack: expect.stringContaining('Bomb'),
      }),
    );
  });

  it('with a render-prop fallback, it exposes the error and a reset callback', () => {
    let throws = true;
    const Toggle = () => <Bomb throws={throws} />;

    render(
      <ErrorBoundary
        fallback={({ error, reset }) => (
          <button
            onClick={() => {
              throws = false;
              reset();
            }}
          >
            {error.message}
          </button>
        )}
      >
        <Toggle />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'boom' }));

    expect(screen.getByRole('status')).toHaveTextContent('ok');
  });

  it('when a resetKey changes after an error, it recovers automatically', () => {
    const { rerender } = render(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[1]}>
        <Bomb throws={true} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('fallback');

    rerender(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[2]}>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('ok');
  });

  it('when the cause remains, retrying shows the fallback again', () => {
    render(
      <ErrorBoundary
        fallback={({ reset }) => <button onClick={reset}>Retry</button>}
      >
        <Bomb throws={true} />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('when resetKeys keep their values, it stays on the fallback', () => {
    const { rerender } = render(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[1]}>
        <Bomb throws={true} />
      </ErrorBoundary>,
    );

    rerender(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[1]}>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('fallback');
  });

  it('when a resetKey is added, it recovers', () => {
    const { rerender } = render(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[1]}>
        <Bomb throws={true} />
      </ErrorBoundary>,
    );

    rerender(
      <ErrorBoundary fallback={<p role="alert">fallback</p>} resetKeys={[1, 2]}>
        <Bomb throws={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('ok');
  });

  it('when resetKeys change without an error, children keep their state', () => {
    const tree = (key: number) => (
      <ErrorBoundary fallback={<p>fallback</p>} resetKeys={[key]}>
        <input aria-label="Name" />
      </ErrorBoundary>
    );
    const { rerender } = render(tree(1));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Ada' },
    });

    rerender(tree(2));

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Ada');
  });

  it('when boundaries are nested, only the closest one falls back', () => {
    render(
      <ErrorBoundary fallback={<p role="alert">page failed</p>}>
        <h1>Page</h1>
        <ErrorBoundary fallback={<p role="alert">widget failed</p>}>
          <Bomb throws={true} />
        </ErrorBoundary>
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('widget failed');
    expect(screen.getByRole('heading', { name: 'Page' })).toBeInTheDocument();
  });
});
