import { catchError, EMPTY, finalize, from, switchMap, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { fetchSettings } from '../../integration/repository';

export const load = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_LOAD').pipe(
    tap(() => {
      store.$isLoading.set(true);
      store.$error.reset();
    }),
    switchMap(() =>
      from(fetchSettings()).pipe(
        tap((settings) => {
          store.$settings.set(settings);
          emit('[TRIGGER]_SYNC_PUSH');
        }),
        catchError((error) => {
          store.$error.set(
            error instanceof Error ? error.message : 'Failed to load settings.',
          );

          return EMPTY;
        }),
        finalize(() => {
          store.$initializing.set(false);
          store.$isLoading.reset();
        }),
      ),
    ),
  );
