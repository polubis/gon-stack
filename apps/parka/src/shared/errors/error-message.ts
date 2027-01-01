/**
 * The real message the failure carried (server `message`, network error text).
 * Never empty: screens show the error state only for a text.
 */
export const errorMessage = (error: unknown): string =>
  (error instanceof Error && error.message) ||
  'Serwer nie podał przyczyny błędu.';

/** For load failures. */
export const loadErrorMessage = errorMessage;
