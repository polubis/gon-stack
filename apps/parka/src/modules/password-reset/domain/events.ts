import type { TriggerEvent } from '@/libs/eda';
import type { Email, Password } from '@/shared/auth/domain/models';

export type Event =
  | TriggerEvent<'[TRIGGER]_REQUEST_LINK', { email: Email }>
  | TriggerEvent<
      '[TRIGGER]_SAVE_PASSWORD',
      { tokenHash: string; password: Password }
    >;
