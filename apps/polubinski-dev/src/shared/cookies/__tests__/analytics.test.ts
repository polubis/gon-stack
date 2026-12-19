import { beforeEach, describe, expect, it } from 'vitest';

import { loadCloudflareWebAnalytics } from '../integration/cloudflare-web-analytics';

const TOKEN = '0123456789abcdef0123456789abcdef';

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
    loadCloudflareWebAnalytics(TOKEN);

    const [beacon] = beacons();

    expect(beacon?.type).toBe('module');
    expect(JSON.parse(beacon?.getAttribute('data-cf-beacon') ?? '{}')).toEqual({
      token: TOKEN,
    });
  });

  it('adds the beacon only once however often consent is confirmed', () => {
    loadCloudflareWebAnalytics(TOKEN);
    loadCloudflareWebAnalytics(TOKEN);

    expect(beacons()).toHaveLength(1);
  });

  it('adds nothing while no site token is configured', () => {
    loadCloudflareWebAnalytics();

    expect(beacons()).toHaveLength(0);
  });
});
