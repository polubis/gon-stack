import type { TriggerEvent } from '@/libs/eda';
import type { Format } from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD'>
  | TriggerEvent<'[TRIGGER]_EXPORT', { format: Format }>
  | TriggerEvent<'[TRIGGER]_RESET_EXPORT'>;
