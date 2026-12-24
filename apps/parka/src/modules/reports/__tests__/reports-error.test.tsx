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
import { reportsBackend } from './reports-backend';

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

describe('report screen crash', () => {
  it('shows an error with a code, the reason and a way back', () => {
    render(<Main />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Wystąpił błąd widoku raportu');
    expect(alert).toHaveTextContent('REPORTS_RENDER');
    expect(alert).toHaveTextContent('boom');
    expect(screen.getByRole('link', { name: 'Wróć' })).toHaveAttribute(
      'href',
      '/app/settings/',
    );
  });

  it('brings the report back after retry', async () => {
    reportsBackend(server);
    render(<Main />);

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await screen.findByRole('heading', { name: 'Raport' });
    expect(screen.queryByText('REPORTS_RENDER')).toBeNull();
  });
});
