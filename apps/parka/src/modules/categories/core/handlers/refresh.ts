import { catchError, EMPTY, switchMap, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { readCategories } from '../actions/read';

/** Reloads the categories after an outside change: no loading state, no error. */
export const refresh = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_REFRESH').pipe(
    switchMap(() =>
      readCategories(store, new AbortController().signal).pipe(
        tap((categories) => store.$categories.set(categories)),
        catchError(() => EMPTY),
      ),
    ),
  );
