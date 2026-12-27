import type { TriggerEvent } from '@/libs/eda';
import type { WalkthroughStep } from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_INIT', { steps: WalkthroughStep[] }>
  | TriggerEvent<'[TRIGGER]_NEXT'>
  | TriggerEvent<'[TRIGGER]_PREV'>
  | TriggerEvent<'[TRIGGER]_GO_TO', { index: number }>
  | TriggerEvent<'[TRIGGER]_TOGGLE_PAUSE'>
  | TriggerEvent<'[TRIGGER]_REPLAY'>
  | TriggerEvent<'[TRIGGER]_TRY'>
  | TriggerEvent<'[TRIGGER]_SKIP'>;
