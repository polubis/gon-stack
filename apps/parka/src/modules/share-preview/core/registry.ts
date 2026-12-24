import { createBus } from './bus';
import { open, retry, submitPassword } from './handlers/open';
import { dismissNotice, loadProgress, setProgress } from './handlers/progress';
import type { Store } from './store';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    open(store, bus),
    retry(store, bus),
    submitPassword(store, bus),
    loadProgress(store, bus),
    setProgress(store, bus),
    dismissNotice(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
