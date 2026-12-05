import type { TokenId } from '../domain/models';
import type { Registry } from './registry';
import type { Store } from './store';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  return {
    load: () => trigger('[TRIGGER]_LOAD'),
    create: (name: string, ttlDays: number | null) =>
      trigger('[TRIGGER]_CREATE', { name, ttlDays }),
    revoke: (id: TokenId) => trigger('[TRIGGER]_REVOKE', { id }),
    resume: (id: TokenId) => trigger('[TRIGGER]_RESUME', { id }),
    extend: (id: TokenId, expiresAt: string) =>
      trigger('[TRIGGER]_EXTEND', { id, expiresAt }),
    remove: (id: TokenId) => trigger('[TRIGGER]_REMOVE', { id }),
    dismissSecret: () => trigger('[TRIGGER]_DISMISS_SECRET'),
    dismissNotice: () => trigger('[TRIGGER]_DISMISS_NOTICE'),
    useTokens: () => store.$tokens.use(),
    useSecret: () => store.$secret.use(),
    useBusyIds: () => store.$busyIds.use(),
    useIsCreating: () => store.$isCreating.use(),
    useInitializing: () => store.$initializing.use(),
    useIsLoading: () => store.$isLoading.use(),
    useError: () => store.$error.use(),
    useNotice: () => store.$notice.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
