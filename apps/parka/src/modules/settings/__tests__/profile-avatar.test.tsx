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
import { stubImageCanvas } from '@/__tests__/stub-image-canvas';
import { ProfileEditModal } from '../presentation/profile-modal';
import { failure, settingsBackend, variants } from './settings-backend';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  stubImageCanvas();
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

const openProfile = async ({
  saved = null as ReturnType<typeof variants> | null,
  uploadError = undefined as string | undefined,
} = {}) => {
  const upload = { error: uploadError, count: 0 };
  server.use(
    http.get('/api/avatar/', () =>
      HttpResponse.json({
        code: 200,
        data: saved ? { variants: saved } : null,
      }),
    ),
    http.post('/api/avatar/', () => {
      upload.count += 1;
      return upload.error
        ? failure(upload.error, 400)
        : HttpResponse.json({
            code: 200,
            data: { variants: variants('u', 2) },
          });
    }),
    ...settingsBackend().handlers,
  );
  window.history.replaceState(null, '', '/app/?modal=profile');
  render(<ProfileEditModal />);
  await screen.findByRole('textbox', { name: 'Imię i nazwisko' });
  return upload;
};

const picture = () =>
  screen.queryByRole('img', { name: 'Twoje zdjęcie profilowe' });
const changeButton = () =>
  screen.getByRole('button', { name: 'Zmień zdjęcie profilowe' });
const choose = (content: BlobPart = new Uint8Array(PNG), name = 'me.png') =>
  userEvent.upload(
    screen.getByLabelText('Wybierz zdjęcie profilowe'),
    new File([content], name, { type: 'image/png' }),
  );
const confirmCrop = async () =>
  userEvent.click(await screen.findByRole('button', { name: 'Zatwierdź' }));

describe('profile picture', () => {
  it('shows the default icon until a picture is uploaded', async () => {
    await openProfile();

    expect(picture()).toBeNull();
  });

  it('shows the picture saved earlier in every size', async () => {
    await openProfile({ saved: variants('u') });

    const img = await screen.findByRole('img', {
      name: 'Twoje zdjęcie profilowe',
    });

    expect(img).toHaveAttribute('srcset', expect.stringContaining('32w'));
    expect(img).toHaveAttribute('srcset', expect.stringContaining('256w'));
  });

  it('replaces the icon with the confirmed picture', async () => {
    const upload = await openProfile();

    await choose();
    await confirmCrop();

    await waitFor(() =>
      expect(picture()).toHaveAttribute('src', expect.stringContaining('v=2')),
    );
    expect(upload.count).toBe(1);
  });

  it('uploads nothing while the crop is open', async () => {
    const upload = await openProfile();

    await choose();

    await screen.findByRole('dialog', { name: 'Przytnij zdjęcie' });
    expect(upload.count).toBe(0);
  });

  it('uploads nothing when the crop is cancelled', async () => {
    const upload = await openProfile();
    await choose();
    await screen.findByRole('dialog', { name: 'Przytnij zdjęcie' });

    await userEvent.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(
      screen.queryByRole('dialog', { name: 'Przytnij zdjęcie' }),
    ).toBeNull();
    expect(upload.count).toBe(0);
    expect(picture()).toBeNull();
  });

  it.each([
    ['is not an image', 'hello', 'File must be a JPEG, PNG, WebP or GIF image'],
    ['is empty', '', 'File is empty'],
  ])('rejects a file that %s', async (_, content, reason) => {
    const upload = await openProfile();

    await choose(content);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('AVATAR_INVALID_FILE');
    expect(alert).toHaveTextContent(reason);
    expect(upload.count).toBe(0);
  });

  it('keeps the old picture and reports a failed upload', async () => {
    await openProfile({ saved: variants('u'), uploadError: 'Broken image' });
    await screen.findByRole('img', { name: 'Twoje zdjęcie profilowe' });

    await choose();
    await confirmCrop();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('AVATAR_UPLOAD_FAILED');
    expect(alert).toHaveTextContent('Broken image');
    expect(picture()).toHaveAttribute('src', expect.stringContaining('v=1'));
    expect(changeButton()).toBeEnabled();
  });

  it('uploads the same picture again on retry', async () => {
    const upload = await openProfile({ uploadError: 'boom' });
    await choose();
    await confirmCrop();
    await screen.findByRole('alert');
    upload.error = undefined;

    // The toast re-enables pointer events by class, which jsdom cannot see
    // while the dialog blocks them on the page.
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));

    await waitFor(() =>
      expect(picture()).toHaveAttribute('src', expect.stringContaining('v=2')),
    );
    expect(upload.count).toBe(2);
  });
});
