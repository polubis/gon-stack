import { render, screen } from '@testing-library/react';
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
import { ScreenHeader } from '@/shared/ui/layout';
import { device, settings, settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
// The device count is remembered for the whole app load: start each test fresh.
beforeEach(() => vi.resetModules());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const backendWith = (devices: number) => {
  const backend = settingsBackend(
    settings({
      devices: Array.from({ length: devices }, (_, i) =>
        device({ id: `device-${i}` }),
      ),
    }),
  );
  server.use(...backend.handlers);
  return backend;
};

const openView = async (form: 'Twoje' | 'Twój' | 'Twoja' = 'Twoje') => {
  const { useOwnerEyebrow } = await import('../presentation/owner-eyebrow');
  const View = () => (
    <ScreenHeader title="Finanse" eyebrow={useOwnerEyebrow(form)} />
  );
  return render(<View />);
};

describe('owner eyebrow of main views', () => {
  it.each([
    ['Twoje', 'Wasze'],
    ['Twój', 'Wasz'],
    ['Twoja', 'Wasza'],
  ] as const)(
    'turns "%s" into "%s" once a second device writes',
    async (mine, ours) => {
      backendWith(2);

      await openView(mine);

      expect(await screen.findByText(ours)).toBeVisible();
      expect(screen.queryByText(mine)).toBeNull();
    },
  );

  it.each([0, 1])('stays personal with %i devices', async (count) => {
    backendWith(count);
    const { Main } = await import('../presentation/main');

    render(<Main />);
    await screen.findByRole('heading', { name: 'Urządzenia' });

    expect(screen.getByText('Twoje')).toBeVisible();
    expect(screen.queryByText('Wasze')).toBeNull();
  });

  it('asks again on the next view after a failed load', async () => {
    const backend = backendWith(2);
    backend.failing.load = 'boom';
    const answered = new Promise<void>((resolve) =>
      server.events.on('response:mocked', () => resolve()),
    );
    const first = await openView();
    await answered;
    first.unmount();
    server.events.removeAllListeners();
    backend.failing.load = undefined;

    // Each attempt is a new view, as when the user moves between screens.
    await vi.waitFor(async () => {
      const next = await openView();
      const shared = screen.queryByText('Wasze');
      next.unmount();
      expect(shared).not.toBeNull();
    });
  });
});
