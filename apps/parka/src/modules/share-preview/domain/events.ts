import type { TriggerEvent } from '@/libs/eda';
import type { ReelId } from '@/modules/knowledge/domain/models';

export type Event =
  | TriggerEvent<'[TRIGGER]_OPEN'>
  | TriggerEvent<'[TRIGGER]_RETRY'>
  | TriggerEvent<'[TRIGGER]_SUBMIT_PASSWORD', { password: string }>
  | TriggerEvent<'[TRIGGER]_LOAD_PROGRESS'>
  | TriggerEvent<'[TRIGGER]_SET_PROGRESS', { reelId: ReelId; done: boolean }>
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>;
