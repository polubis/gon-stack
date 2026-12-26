import type { Registry } from './registry';
import type { Store } from './store';
import type { Format } from '../domain/models';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  return {
    load: () => trigger('[TRIGGER]_LOAD'),
    exportAs: (format: Format) => trigger('[TRIGGER]_EXPORT', { format }),
    resetExport: () => trigger('[TRIGGER]_RESET_EXPORT'),
    useExport: () => store.$export.use(),
    useExpenses: () => store.$expenses.use(),
    useInitializing: () => store.$initializing.use(),
    useIsLoading: () => store.$isLoading.use(),
    useError: () => store.$error.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
