import { vi } from 'vitest';

export const SUBSCRIPTION = {
  endpoint: 'https://push.example.com/send/abc',
  keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
};

type Browser = {
  permission?: NotificationPermission;
  /** What the user picks in the permission prompt. */
  answer?: NotificationPermission;
  subscribed?: boolean;
  /** The browser hands out a subscription without keys. */
  incomplete?: boolean;
};

/**
 * A browser with Web Push that remembers whether this device is subscribed.
 * Undo with `removePushBrowser` and `vi.unstubAllGlobals`.
 */
export const stubPushBrowser = ({
  permission = 'default',
  answer = 'granted',
  subscribed = false,
  incomplete = false,
}: Browser = {}) => {
  let live = subscribed;
  const unsubscribe = vi.fn(async () => {
    live = false;
    return true;
  });
  const subscription = {
    toJSON: () =>
      incomplete ? { endpoint: SUBSCRIPTION.endpoint } : SUBSCRIPTION,
    unsubscribe,
  };
  const pushManager = {
    getSubscription: vi.fn(async () => (live ? subscription : null)),
    subscribe: vi.fn(async () => {
      live = true;
      return subscription;
    }),
  };
  const registration = { pushManager };
  vi.stubGlobal('PushManager', class {});
  vi.stubGlobal('Notification', {
    permission,
    requestPermission: vi.fn(async () => answer),
  });
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      getRegistration: vi.fn(async () => registration),
      register: vi.fn(async () => registration),
      ready: Promise.resolve(registration),
    },
  });

  return { pushManager, unsubscribe };
};

export const removePushBrowser = (): void => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
};
