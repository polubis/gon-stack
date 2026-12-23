import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { Main } from '../presentation/main';
import { device, settings, settingsBackend } from './settings-backend';

const PHONE = {
  model: 'SM-S918B',
  os: 'Android 14',
  browser: 'Chrome',
  screen: '412×915',
};
const BUILT_NAME = 'SM-S918B · Android 14 · Chrome';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() =>
  window.localStorage.setItem('parka:device-id', 'device-aaaa-a3f9'),
);
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const openSettings = () => {
  const backend = settingsBackend(
    settings({
      devices: [
        device({ id: 'device-aaaa-a3f9', ...PHONE }),
        device({
          id: 'device-bbbb-77c1',
          ...PHONE,
          customName: 'Telefon Ani',
        }),
      ],
    }),
  );
  server.use(...backend.handlers);
  return { backend, view: render(<Main />) };
};

/** The list item of the device with this short id. */
const row = async (shortId: string) => {
  await screen.findByRole('heading', { name: 'Urządzenia' });
  return screen
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText(new RegExp(`^${shortId}`)))!;
};

const nameField = async (shortId: string) =>
  within(await row(shortId)).getByRole('textbox', {
    name: `Nazwa urządzenia ${BUILT_NAME}`,
  });

const identifyButton = () =>
  screen.getByRole('button', { name: 'Rozpoznaj to urządzenie' });

describe('device recognition in settings', () => {
  it('names a device by model, system and browser with its short id', async () => {
    openSettings();

    const first = await row('#a3f9');

    expect(within(first).getByText(BUILT_NAME)).toBeVisible();
    expect(within(first).getByText(/412×915/)).toBeVisible();
  });

  it('shows the custom name instead of the built one', async () => {
    openSettings();

    const second = await row('#77c1');

    expect(within(second).getByText('Telefon Ani')).toBeVisible();
    expect(within(second).queryByText(BUILT_NAME)).toBeNull();
  });

  it('marks only the current browser as this device', async () => {
    openSettings();

    const first = await row('#a3f9');
    const second = await row('#77c1');

    expect(within(first).getByText('To urządzenie')).toBeVisible();
    expect(within(second).queryByText('To urządzenie')).toBeNull();
  });

  it('keeps a typed name, trimmed, after reopening', async () => {
    const { view } = openSettings();

    await userEvent.type(await nameField('#a3f9'), '  Mój telefon  {Enter}');
    view.unmount();
    render(<Main />);

    expect(await nameField('#a3f9')).toHaveValue('Mój telefon');
  });

  it('saves the name when the field loses focus', async () => {
    const { view } = openSettings();
    await userEvent.type(await nameField('#a3f9'), 'Służbowy');

    await userEvent.tab();
    view.unmount();
    render(<Main />);

    expect(await nameField('#a3f9')).toHaveValue('Służbowy');
  });

  it('limits the name to 40 characters', async () => {
    openSettings();
    const field = await nameField('#a3f9');

    await userEvent.type(field, 'a'.repeat(45));

    expect(field).toHaveValue('a'.repeat(40));
  });

  it('returns to the built name after clearing with the x button', async () => {
    openSettings();
    const second = await row('#77c1');

    await userEvent.click(
      within(second).getByRole('button', {
        name: /^Wyczyść: Nazwa urządzenia/,
      }),
    );
    expect(await nameField('#77c1')).toHaveFocus();
    await userEvent.tab();

    await waitFor(() =>
      expect(within(second).getByText(BUILT_NAME)).toBeVisible(),
    );
  });

  it('brings back the saved name when saving fails', async () => {
    const { backend } = openSettings();
    const field = await nameField('#77c1');
    backend.failing.save = 'boom';

    await userEvent.type(field, ' 2{Enter}');

    await screen.findByRole('alert');
    expect(field).toHaveValue('Telefon Ani');
  });

  it('focuses and announces the current device on identify', async () => {
    openSettings();
    const first = await row('#a3f9');

    await userEvent.click(identifyButton());

    expect(first).toHaveFocus();
    expect(screen.getByText(/^To urządzenie:/)).toHaveTextContent(
      `To urządzenie: ${BUILT_NAME}, #a3f9`,
    );
  });

  it('asks for an expense first when this browser is unknown', async () => {
    window.localStorage.setItem('parka:device-id', 'device-other');
    openSettings();

    await row('#a3f9');

    expect(identifyButton()).toBeDisabled();
    expect(
      screen.getByText('Dodaj wydatek na tym urządzeniu, aby je tu rozpoznać.'),
    ).toBeVisible();
  });
});
