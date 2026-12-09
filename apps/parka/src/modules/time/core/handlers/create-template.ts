import { catchError, concatMap, EMPTY, from, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { errorMessage } from '@/shared/errors/error-message';
import { notify } from '../actions/notify';
import { write } from '../actions/pending';
import { postTemplate } from '../../integration/repository';

export const createTemplate = (store: Store, bus: Bus) => {
  const { ofType, emit } = bus;
  return ofType('[TRIGGER]_CREATE_TEMPLATE').pipe(
    tap(({ template }) => {
      store.$templates.set([...store.$templates.get(), template]);
    }),
    concatMap(({ template }) =>
      from(write(store, bus, () => postTemplate(template))).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Dodano szablon.' }),
        ),
        catchError((error: unknown) => {
          store.$templates.set(
            store.$templates.get().filter((t) => t.id !== template.id),
          );
          notify(store, {
            tone: 'error',
            title: 'Nie udało się dodać szablonu',
            code: 'TASK_TEMPLATE_CREATE_FAILED',
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_CREATE_TEMPLATE', { template }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
};
