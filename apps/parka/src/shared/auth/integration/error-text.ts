import { MAX_ACCOUNTS } from '../configuration/constraints';

/** The API answers in English; these are its auth messages, in the UI language. */
const REJECTIONS = new Map([
  ['Invalid email or password', 'Błędny e-mail lub hasło.'],
  [
    'Confirm your email before signing in',
    'Potwierdź adres e-mail przed zalogowaniem.',
  ],
  [
    'Unable to sign up with these details',
    'Nie można założyć konta na te dane.',
  ],
  ['Password is too weak', 'Hasło jest zbyt słabe.'],
  ['Enter a valid email address', 'Podaj poprawny adres e-mail.'],
]);

/** Why the server refused; `fallback` for anything it did not name. */
export const authRejectionText = (
  answer: { code: number; message?: string },
  fallback: string,
): string => {
  switch (answer.code) {
    case 409:
      return `Możesz być zalogowany maksymalnie na ${MAX_ACCOUNTS} kontach.`;
    case 429:
      return 'Zbyt wiele prób. Spróbuj ponownie za kilka minut.';
    default:
      return REJECTIONS.get(answer.message ?? '') ?? fallback;
  }
};

/** The request got no readable answer: `fetch` rejects with a `TypeError`. */
export const authFailureText = (error: unknown): string =>
  error instanceof TypeError
    ? 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.'
    : 'Serwer odpowiedział nieprawidłowo. Spróbuj ponownie za chwilę.';
