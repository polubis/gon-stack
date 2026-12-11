import type { Registry } from './registry';
import type { Store } from './store';

/** Public API of the module: triggers and state selectors. */
export const createFacade = (store: Store, trigger: Registry['trigger']) => ({
  open: () => trigger('[TRIGGER]_OPEN'),
  retry: () => trigger('[TRIGGER]_RETRY'),
  submitPassword: (password: string) =>
    trigger('[TRIGGER]_SUBMIT_PASSWORD', { password }),
  useView: () => store.$view.use(),
  slug: store.slug,
  usePassword: () => store.$password.use(),
});

export type Facade = ReturnType<typeof createFacade>;
