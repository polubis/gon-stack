import type { Store } from './store';
import { requestLoad } from './handlers/request-load';
import { load } from './handlers/load';
import { createIncome } from './handlers/create-income';
import { createInvestment } from './handlers/create-investment';
import { addOperation } from './handlers/add-operation';
import { dismissNotice } from './handlers/dismiss-notice';
import { createBus } from './bus';

export const createRegistry = (store: Store) => {
  const bus = createBus();
  const register = bus.createRegistry(
    requestLoad(store, bus),
    load(store, bus),
    createIncome(store, bus),
    createInvestment(store, bus),
    addOperation(store, bus),
    dismissNotice(store, bus),
  );
  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
