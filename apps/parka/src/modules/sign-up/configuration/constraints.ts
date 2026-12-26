export const FEATURE_NAME = 'SignUp';

export const ERROR_CODES = {
  render: 'SIGN_UP_RENDER',
  invalidInput: 'SIGN_UP_INVALID_INPUT',
  rejected: 'SIGN_UP_REJECTED',
} as const;

export const MESSAGES = {
  passwordHint: 'Min. 6 znaków.',
  invalidInput: 'Podaj poprawny e-mail i hasło (min. 6 znaków).',
  rejectedFallback: 'Serwer odrzucił żądanie. Spróbuj ponownie.',
  confirmation: 'Sprawdź skrzynkę e-mail i potwierdź rejestrację.',
} as const;
