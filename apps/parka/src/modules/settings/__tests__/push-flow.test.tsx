import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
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
import { removePushBrowser, stubPushBrowser } from './push-browser-stub';
import { failure, settings, settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => vi.stubEnv('PUBLIC_PARKA_VAPID_PUBLIC_KEY', 'BAAA'));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  removePushBrowser();
});
afterAll(() => server.close());

const openSettings = ({
  pushSaved = false,
  registrationFails = false,
} = {}) => {
  const initial = settings();
  initial.notifications.push = pushSaved;
  const backend = settingsBackend(initial);
  const registration = { failing: registrationFails, attempts: 0 };
  server.use(
    ...backend.handlers,
    http.put('/api/push/', () => {
      registration.attempts += 1;
      return registration.failing
        ? failure('Push nie działa')
        : HttpResponse.json({ code: 200, ok: true });
    }),
  );
  return { backend, registration, view: render(<Main />) };
};

const toggle = () =>
  screen.findByRole('switch', { name: 'Powiadomienia push' });
const enabledToggle = async () => {
  const control = await toggle();
  await waitFor(() => expect(control).toBeEnabled());
  return control;
};

describe('push notifications setting', () => {
  it('turns on once the user allows notifications, and stays on', async () => {
    stubPushBrowser({ answer: 'granted' });
    const { view } = openSettings();

    await userEvent.click(await enabledToggle());
    await waitFor(async () => expect(await toggle()).toBeChecked());
    view.unmount();
    vi.stubGlobal('Notification', { permission: 'granted' });
    render(<Main />);

    await waitFor(async () => expect(await toggle()).toBeChecked());
  });

  it('turns off and unsubscribes this device', async () => {
    const browser = stubPushBrowser({
      permission: 'granted',
      subscribed: true,
    });
    openSettings({ pushSaved: true });
    const control = await enabledToggle();
    await waitFor(() => expect(control).toBeChecked());

    await userEvent.click(control);

    await waitFor(() => expect(control).not.toBeChecked());
    expect(browser.unsubscribe).toHaveBeenCalled();
  });

  it('restores a subscription the browser lost, keeping push on', async () => {
    const browser = stubPushBrowser({ permission: 'granted' });
    openSettings({ pushSaved: true });

    const control = await enabledToggle();

    await waitFor(() => expect(control).toBeChecked());
    expect(browser.pushManager.subscribe).toHaveBeenCalled();
  });

  it('shows off without complaint when the restore fails', async () => {
    stubPushBrowser({ permission: 'granted' });
    const { registration } = openSettings({
      pushSaved: true,
      registrationFails: true,
    });

    const control = await enabledToggle();
    await waitFor(() => expect(registration.attempts).toBe(1));

    expect(control).not.toBeChecked();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('blocks the switch and explains when the user denies permission', async () => {
    stubPushBrowser({ answer: 'denied' });
    openSettings();

    await userEvent.click(await enabledToggle());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('PUSH_PERMISSION_DENIED');
    expect(
      screen.queryByRole('button', { name: 'Spróbuj ponownie' }),
    ).toBeNull();
    expect(await toggle()).toBeDisabled();
    expect(
      screen.getByText(/Powiadomienia są zablokowane w przeglądarce/),
    ).toBeVisible();
  });

  it('offers a retry when turning on fails', async () => {
    stubPushBrowser({ answer: 'granted' });
    const { registration } = openSettings({ registrationFails: true });
    await userEvent.click(await enabledToggle());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nie udało się włączyć powiadomień push');
    expect(alert).toHaveTextContent('PUSH_TOGGLE_FAILED');
    expect(alert).toHaveTextContent('Push nie działa');
    expect(await toggle()).not.toBeChecked();
    registration.failing = false;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(async () => expect(await toggle()).toBeChecked());
  });

  it('explains that this browser cannot push', async () => {
    openSettings();

    const hint = await screen.findByText(
      /Ta przeglądarka nie obsługuje powiadomień push/,
    );

    expect(hint).toBeVisible();
    expect(await toggle()).toBeDisabled();
  });

  it('explains that the server has no push key', async () => {
    vi.stubEnv('PUBLIC_PARKA_VAPID_PUBLIC_KEY', '');
    stubPushBrowser();
    openSettings();

    const hint = await screen.findByText(
      'Powiadomienia push nie są skonfigurowane na serwerze.',
    );

    expect(hint).toBeVisible();
    expect(await toggle()).toBeDisabled();
  });
});
