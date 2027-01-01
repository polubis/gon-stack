import { catchError, concatMap, EMPTY, from, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { notify } from '../actions/notify';
import { applyChange, wordingOf } from '../../domain/changes';
import { saveChange } from '../../integration/repository';

/**
 * Optimistic: the write is pending (shown) until the server answers. A failure
 * drops it, which rolls back that change alone, and offers it again.
 */
export const commit = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_COMMIT').pipe(
    tap((write) => {
      store.$failed.set(store.$failed.get().filter((t) => t !== write.ticket));
      store.$pending.set([...store.$pending.get(), write]);
    }),
    concatMap((write) => {
      const settle = () =>
        store.$pending.set(
          store.$pending.get().filter((p) => p.ticket !== write.ticket),
        );
      return from(saveChange(write.change)).pipe(
        tap(() => {
          store.$data.set(applyChange(store.$data.get(), write.change));
          settle();
          notify(store, {
            tone: 'success',
            message: wordingOf(write.change).success,
          });
        }),
        catchError((error: unknown) => {
          const { failure, code } = wordingOf(write.change);
          store.$failed.set([...store.$failed.get(), write.ticket]);
          settle();
          notify(store, {
            tone: 'error',
            title: failure,
            code,
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_COMMIT', write),
          });
          return EMPTY;
        }),
      );
    }),
  );
