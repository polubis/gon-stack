import type { CookiesE2eId } from '@/shared/cookies/configuration/e2e-ids';

// Unions the ids each module owns, never declares one itself.
export type E2eId = CookiesE2eId;

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface DOMAttributes<T> {
    'data-e2e'?: E2eId;
  }
}
