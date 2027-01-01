import type { TriggerEvent } from '@/libs/eda';
import type { Write } from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD'>
  | TriggerEvent<'[TRIGGER]_COMMIT', Write>
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>;
