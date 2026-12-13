import { beforeEach, describe, expect, it } from 'vitest';

import { loadCloudflareWebAnalytics } from '../integration/cloudflare-web-analytics';

const beacons = () =>
  Array.from(document.scripts).filter((script) =>
    script.src.startsWith('https://static.cloudflareinsights.com/'),
  );

describe('Cloudflare Web Analytics', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it('is absent until asked for', () => {
    expect(beacons()).toHaveLength(0);
  });

  it('adds the beacon with the site token', () => {
    loadCloudflareWebAnalytics();

    const [beacon] = beacons();

    expect(beacon?.type).toBe('module');
    expect(JSON.parse(beacon?.getAttribute('data-cf-beacon') ?? '{}')).toEqual({
      token: expect.stringMatching(/^[0-9a-f]{32}$/),
    });
  });

  it('adds the beacon only once however often consent is confirmed', () => {
    loadCloudflareWebAnalytics();
    loadCloudflareWebAnalytics();

    expect(beacons()).toHaveLength(1);
  });
});
