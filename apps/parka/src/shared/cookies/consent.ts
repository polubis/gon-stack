import { defineStorage } from '@repo/compliance/agreement';
import { consent, type ConsentPart } from '@repo/compliance/consent';
import {
  closeModal,
  isModalOpen,
  openModal,
  settleModal,
  subscribeToModals,
} from '@/shared/router/modal-stack';
import { APP_ROUTER } from '@/shared/router/routes';
import type { CookiesE2eId } from './configuration/e2e-ids';
import { copy } from './presentation/copy';

/** URL id of the preferences dialog (see `shared/router/modal-stack`). */
const PREFERENCES_MODAL = 'cookies';

export const cookiesStorage = defineStorage({
  key: 'parka:cookie-consent',
  version: 2,
  optional: ['performance', 'functional', 'marketing'],
});

const e2e = {
  banner: 'cookies:banner',
  dismiss: 'cookies:dismiss',
  'policy-link': 'cookies:policy-link',
  customize: 'cookies:manage-preferences',
  reject: 'cookies:reject-optional',
  accept: 'cookies:accept-all',
  preferences: 'cookies:preferences',
  close: 'cookies:close',
  'reject-preferences': 'cookies:reject-optional',
  save: 'cookies:save-preferences',
  'accept-preferences': 'cookies:accept-all',
  reopen: 'cookies:reopen',
  toast: 'cookies:saved-toast',
  'toast-dismiss': 'cookies:saved-dismiss',
} satisfies Partial<Record<ConsentPart, CookiesE2eId>>;

// The preferences dialog lives in the URL modal stack: deep links restore it
// and Back closes it.
const route = {
  isOpen: () => isModalOpen(PREFERENCES_MODAL),
  open: () => openModal(PREFERENCES_MODAL),
  close: () => closeModal(PREFERENCES_MODAL),
  subscribe: (listener: () => void) =>
    subscribeToModals(() => {
      if (isModalOpen(PREFERENCES_MODAL)) settleModal(PREFERENCES_MODAL);
      listener();
    }),
};

export const startCookies = () =>
  consent({
    storage: cookiesStorage,
    copy,
    privacyPolicyUrl: APP_ROUTER.privacyPolicy(),
    prefix: 'parka-consent',
    dismissible: true,
    e2e,
    route,
    theme: {
      surface: 'var(--card)',
      text: 'var(--ink)',
      heading: 'var(--ink)',
      muted: 'var(--ink-soft)',
      accent: 'var(--brand)',
      'on-accent': 'var(--on-brand)',
      border: 'var(--line)',
      track: 'var(--track-strong)',
      overlay: 'var(--overlay)',
      shadow: 'var(--shadow-popover-value)',
      'z-dialog': 'var(--z-modal)',
      'z-reopen': 'var(--z-raised)',
      'z-toast': 'var(--z-toast)',
    },
  });
