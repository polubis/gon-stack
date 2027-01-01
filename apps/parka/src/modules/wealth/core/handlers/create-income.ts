import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { notify } from '../actions/notify';
import { ERROR_CODES } from '../../configuration/constraints';
import { postIncome, postIncomeSource } from '../../integration/repository';

/** Optimistic: the income (and its new source) shows before the server answers. */
export const createIncome = (store: Store, { ofType, emit }: Bus) =>
  ofType('[TRIGGER]_CREATE_INCOME').pipe(
    map((payload) => ({
      ...payload,
      previous: {
        incomes: store.$incomes.get(),
        sources: store.$sources.get(),
      },
    })),
    tap(({ income, source }) => {
      if (source) store.$sources.set([...store.$sources.get(), source]);
      store.$incomes.set([...store.$incomes.get(), income]);
    }),
    concatMap(({ income, source, previous }) =>
      from(
        (source ? postIncomeSource(source) : Promise.resolve(null)).then(() =>
          postIncome(income),
        ),
      ).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Dodano przychód.' }),
        ),
        catchError((error: unknown) => {
          store.$incomes.set(previous.incomes);
          store.$sources.set(previous.sources);
          notify(store, {
            tone: 'error',
            title: 'Nie udało się dodać przychodu',
            code: ERROR_CODES.incomeCreate,
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_CREATE_INCOME', { income, source }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
