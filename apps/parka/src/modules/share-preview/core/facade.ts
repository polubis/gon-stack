import type { ReelId, TopicId } from '@/modules/knowledge/domain/models';
import type { RatingCategory } from '../domain/rating';
import type { Registry } from './registry';
import type { Store } from './store';

/** Public API of the module: triggers and state selectors. */
export const createFacade = (store: Store, trigger: Registry['trigger']) => ({
  open: () => trigger('[TRIGGER]_OPEN'),
  retry: () => trigger('[TRIGGER]_RETRY'),
  submitPassword: (password: string) =>
    trigger('[TRIGGER]_SUBMIT_PASSWORD', { password }),
  reloadProgress: () => trigger('[TRIGGER]_LOAD_PROGRESS'),
  setProgress: (reelId: ReelId, done: boolean) =>
    trigger('[TRIGGER]_SET_PROGRESS', { reelId, done }),
  completeLesson: (topicId: TopicId) =>
    trigger('[TRIGGER]_COMPLETE_LESSON', { topicId }),
  rate: (reelId: ReelId, category: RatingCategory) =>
    trigger('[TRIGGER]_RATE', { reelId, category }),
  useRatings: () => store.$ratings.use(),
  dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
  useView: () => store.$view.use(),
  useProgress: () => store.$progress.use(),
  useNotice: () => store.$notice.use(),
  slug: store.slug,
  usePassword: () => store.$password.use(),
});

export type Facade = ReturnType<typeof createFacade>;
