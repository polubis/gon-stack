import { catchError, EMPTY, finalize, from, tap } from 'rxjs';
import { authFailureText } from '@/shared/auth/integration/error-text';
import type { ResetResult } from '../../domain/models';
import type { Store } from '../store';

/** One submit: pending, then the answer or the reason there is none. */
export const run = (store: Store, request: () => Promise<ResetResult>) => {
  store.$pending.set(true);
  store.$result.reset();

  return from(request()).pipe(
    tap((result) => store.$result.set(result)),
    catchError((error: unknown) => {
      store.$result.set({
        status: 'rejected',
        message: authFailureText(error),
      });
      return EMPTY;
    }),
    finalize(() => store.$pending.reset()),
  );
};
