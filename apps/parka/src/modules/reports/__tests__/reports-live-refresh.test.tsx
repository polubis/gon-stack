import { act, render, screen, waitFor } from '@testing-library/react';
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
import { expense, reportsBackend, TODAY } from './reports-backend';

class FakeEventSource {
  static last: FakeEventSource | undefined;
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  constructor() {
    FakeEventSource.last = this;
  }
  close() {}
  emit(event: object) {
    this.onmessage?.({ data: JSON.stringify(event) });
  }
}

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TODAY);
  vi.stubGlobal('EventSource', FakeEventSource);
});
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  FakeEventSource.last = undefined;
});
afterAll(() => server.close());

const pageText = () =>
  screen.getByRole('main').textContent?.replace(/\s/g, ' ') ?? '';

const open = async () => {
  render(<Main />);
  await waitFor(() => expect(pageText()).toContain('42,50 zł'));
};

const changeFromOutside = (domain: 'time' | 'finance') =>
  act(() => FakeEventSource.last?.emit({ domain }));

describe('report live refresh', () => {
  it('adds an expense made elsewhere without a reload or spinner', async () => {
    const api = reportsBackend(server);
    await open();

    api.expenses = [...api.expenses, expense('e-9', 'Lidl', 7.5)];
    changeFromOutside('finance');

    expect(screen.queryByText('Ładowanie danych')).toBeNull();
    await waitFor(() => expect(pageText()).toContain('50,00 zł'));
  });

  it('ignores a change of the time module', async () => {
    const api = reportsBackend(server);
    await open();

    changeFromOutside('time');
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(api.reads).toBe(1);
  });

  it('keeps the shown numbers when the quiet reload fails', async () => {
    const api = reportsBackend(server);
    await open();

    api.failure = 'boom';
    changeFromOutside('finance');
    await waitFor(() => expect(api.reads).toBe(2));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(pageText()).toContain('42,50 zł');
    expect(screen.getByRole('button', { name: 'Pobierz CSV' })).toBeEnabled();
  });
});
