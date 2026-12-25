import { catchError, EMPTY, finalize, from, map, switchMap, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { setReportData } from '../actions/set-report-data';
import {
  fetchCategories,
  fetchExpenses,
  fetchRecurring,
} from '../../integration/repository';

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
      from(
        Promise.all([
          fetchExpenses(ctrl.signal),
          fetchCategories(ctrl.signal),
          fetchRecurring(ctrl.signal),
        ]),
      ).pipe(
        tap((data) => setReportData(store, data)),
        catchError((error) => {
          const isAbort =
            error instanceof DOMException && error.name === 'AbortError';

          if (!isAbort) {
            store.$error.set(
              error instanceof Error
                ? error.message
                : 'Failed to load report data.',
            );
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
