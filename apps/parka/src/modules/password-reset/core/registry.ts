import type { Store } from './store';
import { requestLink } from './handlers/request-link';
import { savePassword } from './handlers/save-password';
import { createBus } from './bus';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    requestLink(store, bus),
    savePassword(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
