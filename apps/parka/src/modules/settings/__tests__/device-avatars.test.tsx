import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Main } from '../presentation/main';
import { device, settings, settingsBackend } from './settings-backend';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const openSettings = () => {
  const backend = settingsBackend(
    settings({
      devices: [
        device({ id: 'device-1', name: 'Safari on iOS', avatar: 'cat' }),
        device({ id: 'device-2', name: 'Chrome on Windows', type: 'desktop' }),
      ],
    }),
  );
  server.use(...backend.handlers);
  return { backend, view: render(<Main />) };
};

const group = (name: string) =>
  screen.findByRole('radiogroup', { name: `Awatar urządzenia ${name}` });

const avatar = async (deviceName: string, name: string) =>
  within(await group(deviceName)).getByRole('radio', { name });

describe('device avatars in settings', () => {
  it('lists every device with its current avatar selected', async () => {
    openSettings();

    const ios = await avatar('Safari on iOS', 'Kot');
    const windows = await avatar('Chrome on Windows', 'Domyślna ikona');

    expect(ios).toBeChecked();
    expect(windows).toBeChecked();
  });

  it('keeps the avatar picked for one device after reopening', async () => {
    const { view } = openSettings();

    await userEvent.click(await avatar('Chrome on Windows', 'Rakieta'));
    view.unmount();
    render(<Main />);

    expect(await avatar('Chrome on Windows', 'Rakieta')).toBeChecked();
    expect(await avatar('Safari on iOS', 'Kot')).toBeChecked();
  });

  it('resets a device to the default icon', async () => {
    const { view } = openSettings();

    await userEvent.click(await avatar('Safari on iOS', 'Domyślna ikona'));
    view.unmount();
    render(<Main />);

    expect(await avatar('Safari on iOS', 'Domyślna ikona')).toBeChecked();
  });

  it('picks an avatar with the keyboard', async () => {
    openSettings();
    const rocket = await avatar('Chrome on Windows', 'Rakieta');
    rocket.focus();

    await userEvent.keyboard(' ');

    expect(rocket).toBeChecked();
  });

  it('restores the previous avatar when saving fails', async () => {
    const { backend } = openSettings();
    const rocket = await avatar('Safari on iOS', 'Rakieta');
    backend.failing.save = 'boom';

    await userEvent.click(rocket);

    await waitFor(() => expect(rocket).not.toBeChecked());
    expect(await avatar('Safari on iOS', 'Kot')).toBeChecked();
  });
});
