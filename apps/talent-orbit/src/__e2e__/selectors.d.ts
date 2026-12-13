import type { HomeE2eId } from '../modules/home/configuration/e2e-ids';
import type { SignInE2eId } from '../modules/sign-in/configuration/e2e-ids';
import type { SignUpE2eId } from '../modules/sign-up/configuration/e2e-ids';
import type { CookiesE2eId } from '../shared/cookies/configuration/e2e-ids';

export type E2eId =
  | HomeE2eId
  | SignInE2eId
  | SignUpE2eId
  | CookiesE2eId
  | `dashboard:${string}`
  | `knowledge-bank:${string}`
  | `organization:${string}`
  | `concept-details:${string}`
  | `questions-library:${string}`
  | `tests:${string}`
  | `exam:${string}`
  | `notes-report:${string}`
  | `roles:${string}`;

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface DOMAttributes<T> {
    'data-e2e'?: E2eId;
  }
}
