import { fireEvent, render, screen } from '@testing-library/react';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { Main } from '../presentation/main';
import { exportBackend } from './data-export-backend';

let shouldThrow = true;

vi.mock('@/shared/ui/layout', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/ui/layout')>();
  return {
    ...actual,
    ScreenHeader: (props: Parameters<typeof actual.ScreenHeader>[0]) => {
      if (shouldThrow) throw new Error('boom');
      return <actual.ScreenHeader {...props} />;
    },
  };
});

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  shouldThrow = true;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe('data export crash', () => {
  it('shows an error with a code, the reason and a way back', () => {
    render(<Main />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Wystąpił błąd widoku eksportu');
    expect(alert).toHaveTextContent('DATA_EXPORT_RENDER');
    expect(alert).toHaveTextContent('boom');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/privacy/',
    );
  });

  it('brings the export back after retry', async () => {
    exportBackend(server);
    render(<Main />);

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await screen.findByRole('button', { name: 'Eksportuj' });
    expect(screen.queryByText('DATA_EXPORT_RENDER')).toBeNull();
  });
});
