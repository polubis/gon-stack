import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { notify } from '../actions/notify';
import { ERROR_CODES } from '../../configuration/constraints';
import { postInvestment } from '../../integration/repository';

export const createInvestment = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_CREATE_INVESTMENT').pipe(
    map(({ investment }) => ({
      investment,
      previous: store.$investments.get(),
    })),
    tap(({ investment }) =>
      store.$investments.set([...store.$investments.get(), investment]),
    ),
    concatMap(({ investment, previous }) =>
      from(postInvestment(investment)).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Dodano inwestycję.' }),
        ),
        catchError((error: unknown) => {
          store.$investments.set(previous);
          notify(store, {
            tone: 'error',
            title: 'Nie udało się dodać inwestycji',
            code: ERROR_CODES.investmentCreate,
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_CREATE_INVESTMENT', { investment }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
