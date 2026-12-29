import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Dialog from '@radix-ui/react-dialog';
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
import { AppUpdateBanner } from '../presentation/app-update-banner';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());
beforeEach(() => vi.stubEnv('PUBLIC_PARKA_APP_VERSION', '1.0.0+aaa'));

const deployed = (version: string) =>
  server.use(http.get('/version.json', () => HttpResponse.json({ version })));

const BANNER = /nowa wersja/i;

describe('app update banner', () => {
  it('stays hidden when the app is up to date', async () => {
    deployed('1.0.0+aaa');
    render(<AppUpdateBanner />);

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('stays hidden when the version cannot be read', async () => {
    server.use(http.get('/version.json', () => HttpResponse.error()));
    render(<AppUpdateBanner />);

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('announces a newer deployed version', async () => {
    deployed('1.0.0+bbb');

    render(<AppUpdateBanner />);

    expect(await screen.findByRole('status')).toHaveTextContent(BANNER);
  });

  it('reloads the page from the banner', async () => {
    deployed('1.0.0+bbb');
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    render(<AppUpdateBanner />);
    await screen.findByRole('status');

    await userEvent.click(screen.getByRole('button', { name: 'Odśwież' }));

    expect(reload).toHaveBeenCalledOnce();
  });

  it('hides the banner once dismissed', async () => {
    deployed('1.0.0+bbb');
    render(<AppUpdateBanner />);
    await screen.findByRole('status');

    await userEvent.click(
      screen.getByRole('button', { name: /zamknij informację/i }),
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('comes back after dismissing when the tab is shown again', async () => {
    deployed('1.0.0+bbb');
    render(<AppUpdateBanner />);
    await screen.findByRole('status');
    await userEvent.click(
      screen.getByRole('button', { name: /zamknij informację/i }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument(),
    );

    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument());
  });

  it('dismisses over an open modal and leaves the modal usable', async () => {
    deployed('1.0.0+bbb');
    render(
      <>
        <Dialog.Root open>
          <Dialog.Portal>
            <Dialog.Content>
              <Dialog.Title>Edycja</Dialog.Title>
              <Dialog.Description>Formularz</Dialog.Description>
              <button type="button">Zapisz</button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <AppUpdateBanner />
      </>,
    );
    await screen.findByRole('status');

    await userEvent.click(
      screen.getByRole('button', { name: /zamknij informację/i }),
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
  });

  it('is reachable by Tab over an open modal and gives focus back', async () => {
    deployed('1.0.0+bbb');
    const user = userEvent.setup();
    render(
      <>
        <Dialog.Root open>
          <Dialog.Portal>
            <Dialog.Content>
              <Dialog.Title>Edycja</Dialog.Title>
              <Dialog.Description>Formularz</Dialog.Description>
              <button type="button">Zapisz</button>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <AppUpdateBanner />
      </>,
    );
    await screen.findByRole('status');
    const save = screen.getByRole('button', { name: 'Zapisz' });
    await waitFor(() => expect(save).toHaveFocus());

    await user.tab();
    expect(screen.getByRole('button', { name: 'Odśwież' })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(save).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
