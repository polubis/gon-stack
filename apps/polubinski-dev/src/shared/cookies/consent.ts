import { defineStorage, type Agreements } from '@repo/compliance/agreement';
import { consent, type ConsentPart } from '@repo/compliance/consent';
import type { CookiesE2eId } from './configuration/e2e-ids';
import { loadCloudflareWebAnalytics } from './integration/cloudflare-web-analytics';
import { copy } from './presentation/copy';

export const PRIVACY_POLICY_URL = '/polityka-prywatnosci/';

export const cookiesStorage = defineStorage({
  key: 'polubinski-dev:cookie-consent',
  version: 2,
  optional: ['performance'],
});

const e2e = {
  banner: 'cookies:banner',
  'policy-link': 'cookies:policy-link',
  customize: 'cookies:customize',
  reject: 'cookies:reject-all',
  accept: 'cookies:accept-all',
  preferences: 'cookies:preferences',
  back: 'cookies:back',
  save: 'cookies:save-preferences',
  reopen: 'cookies:reopen',
} satisfies Partial<Record<ConsentPart, CookiesE2eId>>;

// Cloudflare Web Analytics rides on the "performance" agreement: its copy
// promises visit/traffic-source measurement, so that is the consent to gate on.
const loadAnalyticsIfConsented = (
  agreements: Agreements<'necessary' | 'performance'>,
) => {
  if (agreements.performance) loadCloudflareWebAnalytics();
};

const isPrivacyPolicyPage = (): boolean =>
  window.location.pathname.replace(/\/?$/, '/') === PRIVACY_POLICY_URL;

export const startCookies = () =>
  consent({
    storage: cookiesStorage,
    copy,
    privacyPolicyUrl: PRIVACY_POLICY_URL,
    prefix: 'polubinski-consent',
    manual: isPrivacyPolicyPage(),
    e2e,
    theme: {
      font: 'var(--font-main)',
      heading: 'var(--foreground)',
      surface: 'var(--card)',
      text: 'var(--foreground)',
      muted: 'var(--foreground-secondary)',
      accent: 'var(--primary-500)',
      'on-accent': 'var(--background)',
      border: 'var(--line)',
      track: 'var(--line)',
      overlay: 'var(--overlay)',
      'z-dialog': 'var(--z-cookies)',
      'z-reopen': 'var(--z-cookies)',
      'z-toast': 'var(--z-cookies)',
    },
    onChange: loadAnalyticsIfConsented,
    // An already-running analytics script cannot be unloaded, so withdrawing
    // performance consent reloads the page: the next load never injects it.
    reloadOnWithdraw: ['performance'],
  });
