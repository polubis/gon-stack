import type { Email, Password } from '@/shared/auth/domain/models';
import type { Registry } from './registry';
import type { Store } from './store';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  return {
    requestLink: (email: Email) => trigger('[TRIGGER]_REQUEST_LINK', { email }),
    savePassword: (tokenHash: string, password: Password) =>
      trigger('[TRIGGER]_SAVE_PASSWORD', { tokenHash, password }),
    usePending: () => store.$pending.use(),
    useResult: () => store.$result.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
