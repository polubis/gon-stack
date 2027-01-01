export const FEATURE_NAME = 'PasswordReset';

export const ERROR_CODES = {
  render: 'RESET_RENDER',
  invalidEmail: 'RESET_INVALID_EMAIL',
  requestRejected: 'RESET_REQUEST_REJECTED',
  invalidPassword: 'RESET_INVALID_PASSWORD',
  saveRejected: 'RESET_SAVE_REJECTED',
  linkInvalid: 'RESET_LINK_INVALID',
} as const;

export const MESSAGES = {
  invalidEmail: 'Podaj poprawny adres e-mail.',
  passwordHint: 'Min. 6 znaków.',
  invalidPassword: 'Hasło musi mieć od 6 do 72 znaków.',
  sent: 'Jeśli konto z tym adresem istnieje, wysłaliśmy na nie link do ustawienia nowego hasła. Sprawdź skrzynkę.',
  saved: 'Hasło zostało zmienione. Zaloguj się nowym hasłem.',
  linkInvalid:
    'Link do zmiany hasła jest nieprawidłowy, wygasł albo został już użyty.',
  // The link is spent by the time the password is judged.
  weakPassword:
    'Hasło jest zbyt słabe. Ten link został już użyty, poproś o nowy.',
  rejectedFallback: 'Serwer odrzucił żądanie. Spróbuj ponownie.',
} as const;
