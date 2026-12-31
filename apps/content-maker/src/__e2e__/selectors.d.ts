import type { ContentMakerE2eId } from '@/modules/content-maker/configuration/e2e-ids';

// Unions the ids each module owns, never declares one itself.
export type E2eId = ContentMakerE2eId;

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface DOMAttributes<T> {
    'data-e2e'?: E2eId;
  }
}
