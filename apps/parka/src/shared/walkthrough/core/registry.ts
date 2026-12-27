import { type Store } from './store';
import { init } from './handlers/init';
import { next } from './handlers/next';
import { prev } from './handlers/prev';
import { goTo } from './handlers/go-to';
import { togglePause } from './handlers/toggle-pause';
import { replay } from './handlers/replay';
import { tryStep } from './handlers/try';
import { skip } from './handlers/skip';
import { createBus } from './bus';

export const createRegistry = (store: Store) => {
  const bus = createBus();

  const register = bus.createRegistry(
    init(store, bus),
    next(store, bus),
    prev(store, bus),
    goTo(store, bus),
    togglePause(store, bus),
    replay(store, bus),
    tryStep(store, bus),
    skip(store, bus),
  );

  return { trigger: bus.trigger, register };
};

export type Registry = ReturnType<typeof createRegistry>;
