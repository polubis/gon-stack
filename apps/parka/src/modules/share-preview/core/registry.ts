import { createBus } from './bus';
import { open, retry, submitPassword } from './handlers/open';
import {
  completeLesson,
  dismissNotice,
  loadProgress,
  setProgress,
} from './handlers/progress';
import { loadRatings, rate } from './handlers/rating';
import type { Store } from './store';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    open(store, bus),
    retry(store, bus),
    submitPassword(store, bus),
    loadProgress(store, bus),
    setProgress(store, bus),
    completeLesson(store, bus),
    loadRatings(store, bus),
    rate(store, bus),
    dismissNotice(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
