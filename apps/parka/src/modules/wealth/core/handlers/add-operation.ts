import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { notify } from '../actions/notify';
import { ERROR_CODES } from '../../configuration/constraints';
import { postOperation } from '../../integration/repository';

/** New valuation or contribution of a position, shown before the server answers. */
export const addOperation = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_ADD_OPERATION').pipe(
    map((payload) => ({ ...payload, previous: store.$investments.get() })),
    tap(({ investmentId, operation }) =>
      store.$investments.set(
        store.$investments
          .get()
          .map((i) =>
            i.id === investmentId
              ? { ...i, operations: [...i.operations, operation] }
              : i,
          ),
      ),
    ),
    concatMap(({ investmentId, operation, previous }) =>
      from(postOperation(investmentId, operation)).pipe(
        tap(() =>
          notify(store, {
            tone: 'success',
            message:
              operation.type === 'valuation'
                ? 'Zaktualizowano wycenę.'
                : 'Dodano dopłatę.',
          }),
        ),
        catchError((error: unknown) => {
          store.$investments.set(previous);
          notify(store, {
            tone: 'error',
            title:
              operation.type === 'valuation'
                ? 'Nie udało się zapisać wyceny'
                : 'Nie udało się dodać dopłaty',
            code: ERROR_CODES.operationCreate,
            description: errorMessage(error),
            retry: () =>
              emit('[TRIGGER]_ADD_OPERATION', { investmentId, operation }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
