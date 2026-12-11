import { createBus } from './bus';
import { open, retry, submitPassword } from './handlers/open';
import type { Store } from './store';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    open(store, bus),
    retry(store, bus),
    submitPassword(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
