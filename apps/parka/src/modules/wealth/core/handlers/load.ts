import { catchError, defer, EMPTY, finalize, from, switchMap, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { fetchWealth } from '../../integration/repository';

/** Reads sources, incomes and investments together: all or nothing. */
export const load = (store: Store, { ofType }: Bus) =>
  ofType('[TASK]_LOAD').pipe(
    tap(() => {
      store.$initialized.set(true);
      store.$error.reset();
    }),
    switchMap(() =>
      defer(() => {
        store.$loading.set(true);
        return from(fetchWealth());
      }).pipe(
        tap((data) => {
          store.$sources.set(data.sources);
          store.$incomes.set(data.incomes);
          store.$investments.set(data.investments);
          store.$ready.set(true);
        }),
        catchError((error: unknown) => {
          store.$error.set(errorMessage(error));
          return EMPTY;
        }),
        finalize(() => store.$loading.reset()),
      ),
    ),
  );
