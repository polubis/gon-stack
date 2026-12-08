import type { TriggerEvent } from '@/libs/eda';
import type { WidgetKey } from './models';

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD', { widget: WidgetKey }>
  | TriggerEvent<'[TRIGGER]_REFRESH', { widget: WidgetKey }>;
