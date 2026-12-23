import { http, HttpResponse } from 'msw';
import type { Device } from '@/shared/device/domain/models';
import type { Settings } from '../domain/models';

export const device = (over: Partial<Device> & Pick<Device, 'id'>): Device => ({
  name: 'Chrome on Android',
  type: 'mobile',
  avatar: null,
  customName: null,
  photo: null,
  model: null,
  os: null,
  browser: null,
  screen: null,
  ...over,
});

export const settings = (over: Partial<Settings> = {}): Settings => ({
  profile: { name: 'Ada' },
  notifications: {
    push: false,
    email: true,
    limitWarnings: true,
    receiptConfirmations: true,
    limitAlerts: true,
  },
  devices: [],
  ...over,
});

export const variants = (path: string, version = 1) =>
  [32, 64, 128, 256].map((size) => ({
    size,
    url: `http://cdn/${path}/${size}.webp?v=${version}`,
  }));

export const failure = (message: string, code = 500) =>
  HttpResponse.json({ code, message });

/**
 * Settings API that remembers what was saved, so a test proves persistence by
 * opening the view again. Set `failing.load` or `failing.save` to a message to
 * make that call fail until it is cleared.
 */
export const settingsBackend = (initial: Settings = settings()) => {
  let stored = initial;
  const failing: { load?: string; save?: string } = {};

  return {
    failing,
    handlers: [
      http.get('/api/settings/', () =>
        failing.load
          ? failure(failing.load)
          : HttpResponse.json({ code: 200, data: stored }),
      ),
      http.put('/api/settings/', async ({ request }) => {
        if (failing.save) return failure(failing.save);
        stored = (await request.json()) as Settings;
        return HttpResponse.json({ code: 200, data: stored });
      }),
      http.get('/api/avatar/', () =>
        HttpResponse.json({ code: 200, data: null }),
      ),
    ],
  };
};
