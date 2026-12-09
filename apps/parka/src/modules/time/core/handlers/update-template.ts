import { catchError, concatMap, EMPTY, from, map, tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { errorMessage } from '@/shared/errors/error-message';
import { notify } from '../actions/notify';
import { write } from '../actions/pending';
import { putTemplate } from '../../integration/repository';

export const updateTemplate = (store: Store, bus: Bus) => {
  const { ofType, emit } = bus;
  return ofType('[TRIGGER]_UPDATE_TEMPLATE').pipe(
    map(({ template }) => ({ template, previous: store.$templates.get() })),
    tap(({ template, previous }) => {
      store.$templates.set(
        previous.map((t) => (t.id === template.id ? template : t)),
      );
    }),
    concatMap(({ template, previous }) =>
      from(write(store, bus, () => putTemplate(template))).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Zapisano zmiany.' }),
        ),
        catchError((error: unknown) => {
          store.$templates.set(previous);
          notify(store, {
            tone: 'error',
            title: 'Nie udało się zapisać zmian',
            code: 'TASK_TEMPLATE_UPDATE_FAILED',
            description: errorMessage(error),
            retry: () => emit('[TRIGGER]_UPDATE_TEMPLATE', { template }),
          });
          return EMPTY;
        }),
      ),
    ),
  );
};
