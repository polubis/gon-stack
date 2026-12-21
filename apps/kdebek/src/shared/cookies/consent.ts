import { defineStorage, type Agreements } from '@repo/compliance/agreement';
import { consent, type ConsentPart } from '@repo/compliance/consent';
import type { CookiesE2eId } from './configuration/e2e-ids';
import { loadCloudflareWebAnalytics } from './integration/cloudflare-web-analytics';
import { copy } from './presentation/copy';

export const PRIVACY_POLICY_URL = '/polityka-prywatnosci/';

export const cookiesStorage = defineStorage({
  key: 'kdebek:cookie-consent',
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
    prefix: 'kdebek-consent',
    manual: isPrivacyPolicyPage(),
    e2e,
    theme: {
      font: 'var(--font-sans)',
      heading: 'var(--color-secondary)',
      'heading-font': 'var(--font-display)',
      'heading-style': 'italic',
      surface: 'var(--color-card)',
      text: 'var(--color-ink)',
      muted: 'var(--color-ink-light)',
      accent: 'var(--color-primary-dark)',
      'on-accent': 'var(--color-on-primary)',
      border: 'var(--color-line)',
      track: 'var(--color-line)',
      overlay: 'var(--color-overlay)',
      shadow: 'var(--shadow-md)',
      'z-dialog': 'var(--z-index-cookies)',
      'z-reopen': 'var(--z-index-cookies)',
      'z-toast': 'var(--z-index-cookies)',
    },
    onChange: loadAnalyticsIfConsented,
    // An already-running analytics script cannot be unloaded, so withdrawing
    // performance consent reloads the page: the next load never injects it.
    reloadOnWithdraw: ['performance'],
  });
