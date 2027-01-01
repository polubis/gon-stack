import { catchError, EMPTY, finalize, map, switchMap, tap } from 'rxjs';
import { loadErrorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { readCategories } from '../actions/read';

export const load = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_LOAD').pipe(
    tap(() => {
      // A retry after a failed load has no data yet: back to the skeleton.
      if (store.$error.get() !== null) store.$initializing.set(true);
      store.$isLoading.set(true);
      store.$error.reset();
    }),
    map(() => new AbortController()),
    switchMap((ctrl) =>
      readCategories(store, ctrl.signal).pipe(
        tap((categories) => store.$categories.set(categories)),
        catchError((error) => {
          const isAbort =
            error instanceof DOMException && error.name === 'AbortError';

          if (!isAbort) {
            store.$error.set(loadErrorMessage(error));
          }

          return EMPTY;
        }),
        finalize(() => {
          store.$initializing.set(false);
          store.$isLoading.reset();
          ctrl.abort();
        }),
      ),
    ),
  );
