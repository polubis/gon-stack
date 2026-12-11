import type { TriggerEvent } from '@/libs/eda';

export type Event =
  | TriggerEvent<'[TRIGGER]_OPEN'>
  | TriggerEvent<'[TRIGGER]_RETRY'>
  | TriggerEvent<'[TRIGGER]_SUBMIT_PASSWORD', { password: string }>;
