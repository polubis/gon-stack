import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { stubNodeFormData } from '@/__tests__/stub-node-form-data';
import {
  fetchSettings,
  postAvatar,
  postDevicePhoto,
  putPushSubscription,
  putSettings,
} from '../integration/repository';
import type { Settings } from '../domain/models';
import { failure, settings, settingsBackend } from './settings-backend';

const SETTINGS: Settings = settings({
  profile: { name: 'Ada' },
});

const VARIANTS = [{ size: 64, url: 'https://cdn.example.com/p-64.webp' }];

const server = setupServer();

beforeAll(async () => {
  await stubNodeFormData();
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});

describe('settings repository', () => {
  it('loads settings of the account', async () => {
    server.use(
      http.get('/api/settings/', () =>
        HttpResponse.json({ code: 200, data: SETTINGS }),
      ),
    );

    const settings = await fetchSettings();

    expect(settings).toEqual(SETTINGS);
  });

  it('fails the load with the server message', async () => {
    server.use(http.get('/api/settings/', () => failure('Sesja wygasła', 401)));

    await expect(fetchSettings()).rejects.toThrow('Sesja wygasła');
  });

  it('asks once for callers that load together', async () => {
    let requests = 0;
    server.use(
      http.get('/api/settings/', () => {
        requests += 1;
        return HttpResponse.json({ code: 200, data: SETTINGS });
      }),
    );

    await Promise.all([fetchSettings(), fetchSettings()]);

    expect(requests).toBe(1);
  });

  it('asks the server again once a load is answered', async () => {
    server.use(...settingsBackend(SETTINGS).handlers);
    await fetchSettings();
    server.use(
      ...settingsBackend(settings({ profile: { name: 'Grace' } })).handlers,
    );

    expect((await fetchSettings()).profile.name).toBe('Grace');
  });

  it('loads the saved values after a save', async () => {
    server.use(...settingsBackend(SETTINGS).handlers);
    await fetchSettings();

    await putSettings(settings({ profile: { name: 'Ada L.' } }));

    expect((await fetchSettings()).profile.name).toBe('Ada L.');
  });

  it('saves settings and returns what the server stored', async () => {
    let sent: unknown;
    server.use(
      http.put('/api/settings/', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ code: 200, data: SETTINGS });
      }),
    );
    const next = settings({ profile: { name: 'Ada L.' } });

    const saved = await putSettings(next);

    expect(sent).toEqual(next);
    expect(saved).toEqual(SETTINGS);
  });

  it('fails the save with the server message', async () => {
    server.use(http.put('/api/settings/', () => failure('Zła nazwa', 422)));

    await expect(putSettings(SETTINGS)).rejects.toThrow('Zła nazwa');
  });

  it('uploads an avatar and returns its variants', async () => {
    let body = '';
    server.use(
      http.post('/api/avatar/', async ({ request }) => {
        body = await request.text();
        return HttpResponse.json({ code: 200, data: { variants: VARIANTS } });
      }),
    );

    const avatar = await postAvatar(new File(['x'], 'me.png'));

    expect(body).toContain('name="file"');
    expect(avatar).toEqual({ variants: VARIANTS });
  });

  it('fails the avatar upload with the server message', async () => {
    server.use(http.post('/api/avatar/', () => failure('Za duży plik', 413)));

    await expect(postAvatar(new File(['x'], 'me.png'))).rejects.toThrow(
      'Za duży plik',
    );
  });

  it('uploads a device photo for the chosen device', async () => {
    let body = '';
    server.use(
      http.post('/api/device-photo/', async ({ request }) => {
        body = await request.text();
        return HttpResponse.json({ code: 200, data: { variants: VARIANTS } });
      }),
    );

    const photo = await postDevicePhoto('device-1', new File(['x'], 'd.png'));

    expect(body).toContain('device-1');
    expect(photo).toEqual({ variants: VARIANTS });
  });

  it('fails the device photo upload with the server message', async () => {
    server.use(
      http.post('/api/device-photo/', () => failure('Zły format', 415)),
    );

    await expect(
      postDevicePhoto('device-1', new File(['x'], 'd.png')),
    ).rejects.toThrow('Zły format');
  });

  it('sends the push subscription to the server', async () => {
    let sent: unknown;
    server.use(
      http.put('/api/push/', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ code: 200, data: null });
      }),
    );
    const subscription = {
      endpoint: 'https://push.example.com/send/abc',
      keys: { p256dh: 'p', auth: 'a' },
    };

    await putPushSubscription(subscription);

    expect(sent).toEqual(subscription);
  });

  it('fails the push subscription with the server message', async () => {
    server.use(http.put('/api/push/', () => failure('Push nie działa', 500)));

    await expect(
      putPushSubscription({ endpoint: 'e', keys: { p256dh: 'p', auth: 'a' } }),
    ).rejects.toThrow('Push nie działa');
  });
});
