import { defineStorage } from '../agreement.js';
import type { ConsentConfig } from '../consent.js';

export const storage = defineStorage({
  key: 'test:consent',
  version: 1,
  optional: ['performance', 'marketing'],
});

export const config = {
  storage,
  privacyPolicyUrl: '/privacy/',
  copy: {
    banner: {
      title: 'Your privacy',
      description: 'We use cookies.',
      policyLinkLabel: 'Read the policy',
      customize: 'Customize',
      reject: 'Reject',
      accept: 'Accept',
    },
    preferences: {
      title: 'Preferences',
      description: 'Pick categories.',
      save: 'Save choice',
      back: 'Back',
      categories: {
        necessary: { title: 'Necessary', description: 'Always on.' },
        performance: { title: 'Performance', description: 'Statistics.' },
        marketing: { title: 'Marketing', description: 'Campaigns.' },
      },
    },
    reopenLabel: 'Cookie settings',
  },
} satisfies ConsentConfig<'necessary' | 'performance' | 'marketing'>;

export const seed = (
  preferences: Record<string, boolean>,
  updatedAt = new Date().toISOString(),
  version = 1,
) =>
  window.localStorage.setItem(
    storage.key,
    JSON.stringify({ version, preferences, updatedAt }),
  );

export const stored = () =>
  JSON.parse(window.localStorage.getItem(storage.key) ?? 'null') as {
    preferences: Record<string, boolean>;
  } | null;
