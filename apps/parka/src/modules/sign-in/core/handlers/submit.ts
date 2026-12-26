import { catchError, EMPTY, exhaustMap, finalize, from, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { signIn } from '../../integration/repository';
import { authFailureText } from '@/shared/auth/integration/error-text';

export const submit = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_SUBMIT').pipe(
    exhaustMap(({ credentials }) => {
      store.$pending.set(true);
      store.$error.reset();

      return from(signIn(credentials)).pipe(
        tap((result) => {
          switch (result.status) {
            case 'redirected':
              store.$redirected.set(true);
              return;
            case 'rejected':
              store.$error.set(result.message);
              return;
            default: {
              const exhaustive: never = result;
              return exhaustive;
            }
          }
        }),
        catchError((error: unknown) => {
          store.$error.set(authFailureText(error));
          return EMPTY;
        }),
        finalize(() => store.$pending.reset()),
      );
    }),
  );
