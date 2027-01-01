/** The real message the failure carried (server `message`, network error text). */
export const errorMessage = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : 'Unknown error';

/** For load failures. Never empty: screens show the error state only for a text. */
export const loadErrorMessage = (error: unknown): string =>
  (error instanceof Error && error.message) ||
  'Serwer nie podał przyczyny błędu.';
