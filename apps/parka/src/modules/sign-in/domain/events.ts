import type { TriggerEvent } from '@/libs/eda';
import type { Credentials } from '@/shared/auth/domain/models';

export type Event = TriggerEvent<
  '[TRIGGER]_SUBMIT',
  { credentials: Credentials }
>;
