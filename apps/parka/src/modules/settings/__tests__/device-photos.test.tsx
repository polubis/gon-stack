import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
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
import { stubNodeFormData } from '@/__tests__/stub-node-form-data';
import { Main } from '../presentation/main';
import {
  device,
  failure,
  settings,
  settingsBackend,
  variants,
} from './settings-backend';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(async () => {
  await stubNodeFormData();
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

const openSettings = async ({
  uploadError = undefined as string | undefined,
  slow = false,
} = {}) => {
  /** Raw multipart bodies, the form fields stay readable in them. */
  const upload = { error: uploadError, bodies: [] as string[] };
  server.use(
    http.post('/api/device-photo/', async ({ request }) => {
      upload.bodies.push(await request.text());
      if (slow) await delay('infinite');
      return upload.error
        ? failure(upload.error, 400)
        : HttpResponse.json({
            code: 200,
            data: { variants: variants('d', 2) },
          });
    }),
    ...settingsBackend(
      settings({
        devices: [device({ id: 'device-1', customName: 'Telefon Ani' })],
      }),
    ).handlers,
  );
  render(<Main />);
  await screen.findByRole('button', { name: 'Dodaj zdjęcie' });
  return upload;
};

/** The device picture is decorative: an image with an empty name. */
const photo = () => screen.queryByRole('presentation', { hidden: true });
const choose = (content: BlobPart = new Uint8Array(PNG)) =>
  userEvent.upload(
    screen.getByLabelText('Wybierz zdjęcie urządzenia Telefon Ani'),
    new File([content], 'phone.png', { type: 'image/png' }),
  );
const confirmCrop = async () =>
  userEvent.click(await screen.findByRole('button', { name: 'Zatwierdź' }));

describe('device photo in settings', () => {
  it('offers to add a photo for a device without one', async () => {
    await openSettings();

    expect(photo()).toBeNull();
  });

  it('shows the uploaded photo and offers to change it', async () => {
    const upload = await openSettings();

    await choose();
    await confirmCrop();

    await waitFor(() =>
      expect(photo()).toHaveAttribute('src', expect.stringContaining('v=2')),
    );
    expect(photo()).toHaveAttribute('srcset', expect.stringContaining('32w'));
    expect(
      await screen.findByRole('button', { name: 'Zmień zdjęcie urządzenia' }),
    ).toBeEnabled();
    expect(upload.bodies).toHaveLength(1);
    expect(upload.bodies[0]).toMatch(/name="deviceId"\r\n\r\ndevice-1\r\n/);
  });

  it('previews the photo and locks the button while uploading', async () => {
    await openSettings({ slow: true });

    await choose();
    await confirmCrop();

    expect(
      await screen.findByRole('button', { name: 'Przesyłanie…' }),
    ).toBeDisabled();
    expect(photo()).toHaveAttribute('src', 'blob:preview');
  });

  it('uploads nothing when the crop is cancelled', async () => {
    const upload = await openSettings();
    await choose();
    await screen.findByRole('dialog', { name: 'Przytnij zdjęcie' });

    await userEvent.click(screen.getByRole('button', { name: 'Anuluj' }));

    expect(upload.bodies).toHaveLength(0);
    expect(photo()).toBeNull();
  });

  it('rejects a file that is not an image', async () => {
    const upload = await openSettings();

    await choose('hello');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('DEVICE_PHOTO_INVALID_FILE');
    expect(alert).toHaveTextContent(
      'File must be a JPEG, PNG, WebP or GIF image',
    );
    expect(upload.bodies).toHaveLength(0);
  });

  it('removes the preview and reports a failed upload', async () => {
    await openSettings({ uploadError: 'Broken image' });

    await choose();
    await confirmCrop();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('DEVICE_PHOTO_UPLOAD_FAILED');
    expect(alert).toHaveTextContent('Broken image');
    expect(photo()).toBeNull();
    expect(screen.getByRole('button', { name: 'Dodaj zdjęcie' })).toBeEnabled();
  });

  it('uploads the photo again on retry', async () => {
    const upload = await openSettings({ uploadError: 'boom' });
    await choose();
    await confirmCrop();
    await screen.findByRole('alert');
    upload.error = undefined;

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    await waitFor(() =>
      expect(photo()).toHaveAttribute('src', expect.stringContaining('v=2')),
    );
  });
});
