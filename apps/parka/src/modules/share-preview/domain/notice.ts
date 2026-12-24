import type { ToastNotice } from '@/shared/ui/toast';

/** Failure toast of the public page; a fresh `id` mounts it again. */
export type Notice = Extract<ToastNotice, { tone: 'error' }> & { id: number };

const SAVE_FAILURES: Record<number, string> = {
  401: 'Hasło linku się zmieniło. Odśwież stronę.',
  403: 'Hasło linku się zmieniło. Odśwież stronę.',
  404: 'Ta rolka nie jest już udostępniona.',
  410: 'Czas dostępu do tych materiałów minął.',
  409: 'Ta rolka jest już oceniona na koncie. Zaloguj się, aby zmienić ocenę.',
  429: 'Zbyt wiele prób. Spróbuj ponownie później.',
};

/** Why a mark or a rating was not saved; `status` is the code the API answered, if it did. */
export const saveFailure = (status: number | null): string =>
  (status === null ? undefined : SAVE_FAILURES[status]) ??
  'Sprawdź połączenie i spróbuj ponownie.';
