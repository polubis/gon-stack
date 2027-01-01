import { catchError, defer, EMPTY, finalize, from, switchMap, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { notify } from '../actions/notify';
import { ERROR_CODES } from '../../configuration/constraints';
import { fetchWealth } from '../../integration/repository';

/** Reads everything; data already on screen stays there while and if it fails. */
export const load = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_LOAD').pipe(
    tap(() => store.$error.reset()),
    switchMap(() =>
      defer(() => {
        store.$loading.set(true);
        return from(fetchWealth());
      }).pipe(
        tap((data) => {
          store.$data.set(data);
          store.$ready.set(true);
        }),
        catchError((error: unknown) => {
          if (store.$ready.get())
            notify(store, {
              tone: 'error',
              title: 'Nie udało się odświeżyć danych',
              code: ERROR_CODES.load,
              description: errorMessage(error),
              retry: () => emit('[TRIGGER]_LOAD'),
            });
          else store.$error.set(errorMessage(error));
          return EMPTY;
        }),
        finalize(() => store.$loading.reset()),
      ),
    ),
  );
