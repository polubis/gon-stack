import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { errorMessage } from '@/shared/errors/error-message';
import { notify } from '../actions/notify';
import { write } from '../actions/pending';
import { removeTemplate } from '../../integration/repository';

export const deleteTemplate = (store: Store, bus: Bus) => {
  const { ofType, emit } = bus;
  return ofType('[TRIGGER]_DELETE_TEMPLATE').pipe(
    map(({ id }) => ({ id, previous: store.$templates.get() })),
    tap(({ id, previous }) => {
      store.$templates.set(previous.filter((t) => t.id !== id));
    }),
    concatMap(({ id, previous }) =>
      from(write(store, bus, () => removeTemplate(id))).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Usunięto szablon.' }),
        ),
        catchError((error: unknown) => {
          store.$templates.set(previous);
          notify(store, {
            tone: 'error',
            title: 'Nie udało się usunąć szablonu',
            code: 'TASK_TEMPLATE_DELETE_FAILED',
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_DELETE_TEMPLATE', { id }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
};
