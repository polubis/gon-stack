import type { TriggerEvent } from '@/libs/eda';
import type { KnowledgeFilters } from './filters';
import type { ShareInput } from './shares';
import type {
  Catalog,
  CatalogId,
  Category,
  CategoryId,
  Reel,
  ReelId,
  Tag,
  TagId,
  Topic,
  TopicId,
} from './models';

/** What the lists show: every topic the filters let through. */
export type View = { filters: KnowledgeFilters };

export type Event =
  | TriggerEvent<'[TRIGGER]_LOAD', { view: View }>
  | TriggerEvent<'[TRIGGER]_REFRESH'>
  | TriggerEvent<'[TRIGGER]_CREATE_CATEGORY', { category: Category }>
  | TriggerEvent<'[TRIGGER]_UPDATE_CATEGORY', { category: Category }>
  | TriggerEvent<'[TRIGGER]_DELETE_CATEGORY', { id: CategoryId }>
  | TriggerEvent<'[TRIGGER]_CREATE_CATALOG', { catalog: Catalog }>
  | TriggerEvent<'[TRIGGER]_UPDATE_CATALOG', { catalog: Catalog }>
  | TriggerEvent<'[TRIGGER]_DELETE_CATALOG', { id: CatalogId }>
  | TriggerEvent<'[TRIGGER]_CREATE_TAG', { tag: Tag }>
  | TriggerEvent<'[TRIGGER]_UPDATE_TAG', { tag: Tag }>
  | TriggerEvent<'[TRIGGER]_DELETE_TAG', { id: TagId }>
  | TriggerEvent<'[TRIGGER]_CREATE_TOPIC', { topic: Topic }>
  | TriggerEvent<'[TRIGGER]_UPDATE_TOPIC', { topic: Topic }>
  | TriggerEvent<'[TRIGGER]_DELETE_TOPIC', { id: TopicId }>
  | TriggerEvent<'[TRIGGER]_LOAD_REELS', { topicId: TopicId }>
  | TriggerEvent<'[TRIGGER]_CREATE_REEL', { reel: Reel }>
  | TriggerEvent<'[TRIGGER]_UPDATE_REEL', { reel: Reel }>
  | TriggerEvent<'[TRIGGER]_DELETE_REEL', { id: ReelId }>
  | TriggerEvent<'[TRIGGER]_UPLOAD_REEL_MEDIA', { reelId: ReelId; file: File }>
  | TriggerEvent<'[TRIGGER]_REMOVE_REEL_MEDIA', { reelId: ReelId }>
  | TriggerEvent<'[TRIGGER]_SET_PROGRESS', { reelId: ReelId; done: boolean }>
  | TriggerEvent<'[TRIGGER]_RESET_TOPIC_PROGRESS', { topicId: TopicId }>
  | TriggerEvent<'[TRIGGER]_COMPLETE_TOPIC_PROGRESS', { topicId: TopicId }>
  | TriggerEvent<'[TRIGGER]_LOAD_DEMO'>
  | TriggerEvent<'[TRIGGER]_DISMISS_NOTICE'>
  | TriggerEvent<'[TRIGGER]_LOAD_SHARES', { force: boolean }>
  | TriggerEvent<'[TRIGGER]_CREATE_SHARE', { id: string; input: ShareInput }>
  | TriggerEvent<'[TRIGGER]_UPDATE_SHARE', { id: string; input: ShareInput }>
  | TriggerEvent<'[TRIGGER]_DELETE_SHARE', { id: string }>
  | TriggerEvent<'[TRIGGER]_CLEAR_SHARE_DRAFT'>;
