const SCRIPT_ELEMENT_ID = 'cloudflare-web-analytics';
const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

// TODO(owner): paste the Cloudflare Web Analytics site token for polubinski.dev here.
// Empty token = beacon is never injected, even after consent.
const BEACON_TOKEN = '';

// Injected on demand (never present in the initial HTML) so the beacon is
// only ever requested once a visitor has consented to the performance
// category — the id guard keeps repeated consent updates from adding it twice.
export const loadCloudflareWebAnalytics = (
  token: string = BEACON_TOKEN,
): void => {
  if (typeof document === 'undefined') return;
  if (!token) return;
  if (document.getElementById(SCRIPT_ELEMENT_ID)) return;

  const script = document.createElement('script');
  script.id = SCRIPT_ELEMENT_ID;
  script.type = 'module';
  script.src = BEACON_SRC;
  script.setAttribute('data-cf-beacon', JSON.stringify({ token }));

  document.head.appendChild(script);
};
