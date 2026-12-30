/** How many accounts one browser can be signed in to at once. */
export const MAX_ACCOUNTS = 5;

export const ERROR_CODES = {
  load: 'ACCOUNTS_LOAD_FAILED',
  switch: 'ACCOUNT_SWITCH_FAILED',
  logout: 'ACCOUNT_LOGOUT_FAILED',
} as const;

/** URL ids of the account modals (see `shared/router/modal-stack`). */
export const ACCOUNT_MODAL = 'account';
export const PROFILE_MODAL = 'profile';
export const LOGOUT_MODAL = 'logout';
export const LOGOUT_ALL_MODAL = 'logout-all';

export const MIN_PASSWORD_LENGTH = 6;

export const PROFILE_NAME_MAX_LENGTH = 100;

export const INVALID_CREDENTIALS_MESSAGE = `Podaj poprawny e-mail i hasło (min. ${MIN_PASSWORD_LENGTH} znaków).`;
