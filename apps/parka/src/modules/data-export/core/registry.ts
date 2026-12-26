import type { Store } from './store';
import { load } from './handlers/load';
import { exportData, resetExport } from './handlers/export';
import { createBus } from './bus';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    load(store, bus),
    exportData(store, bus),
    resetExport(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
