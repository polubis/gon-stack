import type { TriggerEvent } from '@/libs/eda';
import type { ReelId, TopicId } from '@/modules/knowledge/domain/models';
import type { RatingCategory } from './rating';

export type Event =
  | TriggerEvent<'[TRIGGER]_OPEN'>
  | TriggerEvent<'[TRIGGER]_RETRY'>
  | TriggerEvent<'[TRIGGER]_SUBMIT_PASSWORD', { password: string }>
  | TriggerEvent<'[TRIGGER]_LOAD_PROGRESS'>
  | TriggerEvent<'[TRIGGER]_SET_PROGRESS', { reelId: ReelId; done: boolean }>
  | TriggerEvent<'[TRIGGER]_COMPLETE_LESSON', { topicId: TopicId }>
  | TriggerEvent<'[TRIGGER]_LOAD_RATINGS'>
  | TriggerEvent<'[TRIGGER]_RATE', { reelId: ReelId; category: RatingCategory }>
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>;
