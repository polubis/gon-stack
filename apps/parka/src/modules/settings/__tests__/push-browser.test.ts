import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PushPermissionError,
  disablePush,
  enablePush,
  readPushState,
  resubscribePush,
} from '../integration/push';
import {
  SUBSCRIPTION,
  removePushBrowser,
  stubPushBrowser,
} from './push-browser-stub';

beforeEach(() =>
  vi.stubEnv('PUBLIC_PARKA_VAPID_PUBLIC_KEY', 'BKgEihISCNMw-_A'),
);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  removePushBrowser();
});

describe('browser push', () => {
  it('reports unsupported when the browser has no web push', async () => {
    const state = await readPushState();

    expect(state).toBe('unsupported');
  });

  it('reports unconfigured when the server has no public key', async () => {
    stubPushBrowser();
    vi.stubEnv('PUBLIC_PARKA_VAPID_PUBLIC_KEY', '');

    const state = await readPushState();

    expect(state).toBe('unconfigured');
  });

  it.each([
    ['blocked', 'denied', false],
    ['off', 'default', false],
    ['off', 'default', true],
    ['off', 'granted', false],
    ['on', 'granted', true],
  ] as const)(
    'reports %s with permission %s and subscribed %s',
    async (expected, permission, subscribed) => {
      stubPushBrowser({ permission, subscribed });

      const state = await readPushState();

      expect(state).toBe(expected);
    },
  );

  it('subscribes the device after the user grants permission', async () => {
    stubPushBrowser({ answer: 'granted' });

    const subscription = await enablePush();

    expect(subscription).toEqual(SUBSCRIPTION);
    expect(await readPushState()).toBe('off');
  });

  it.each(['default', 'denied'] as const)(
    'refuses to subscribe when the prompt answer is %s',
    async (answer) => {
      const browser = stubPushBrowser({ answer });

      const attempt = enablePush();

      await expect(attempt).rejects.toBeInstanceOf(PushPermissionError);
      await expect(attempt).rejects.toMatchObject({ permission: answer });
      expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
    },
  );

  it('rejects an incomplete subscription from the browser', async () => {
    stubPushBrowser({ incomplete: true });

    const attempt = enablePush();

    await expect(attempt).rejects.toThrow('incomplete push subscription');
  });

  it('reuses the live subscription without subscribing again', async () => {
    const browser = stubPushBrowser({
      permission: 'granted',
      subscribed: true,
    });

    const subscription = await resubscribePush();

    expect(subscription).toEqual(SUBSCRIPTION);
    expect(browser.pushManager.subscribe).not.toHaveBeenCalled();
  });

  it('subscribes silently when the browser dropped the subscription', async () => {
    stubPushBrowser({ permission: 'granted' });

    const subscription = await resubscribePush();

    expect(subscription).toEqual(SUBSCRIPTION);
    expect(await readPushState()).toBe('on');
  });

  it('unsubscribes this device', async () => {
    stubPushBrowser({ permission: 'granted', subscribed: true });

    await disablePush();

    expect(await readPushState()).toBe('off');
  });

  it('does nothing when the device has no subscription', async () => {
    const browser = stubPushBrowser();

    await disablePush();

    expect(browser.unsubscribe).not.toHaveBeenCalled();
  });
});
