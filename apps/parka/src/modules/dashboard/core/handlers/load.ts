import {
  catchError,
  EMPTY,
  finalize,
  from,
  groupBy,
  map,
  mergeMap,
  merge,
  switchMap,
  tap,
} from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { READERS } from '../../integration/repository';
import type { Resource, WidgetKey } from '../../domain/models';

type Ask = { widget: WidgetKey; quiet: boolean };

const isAbort = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

type Target<T> = { set: (value: Resource<T>) => void };

const run = <T>(
  target: Target<T>,
  reader: (signal: AbortSignal) => Promise<T>,
  quiet: boolean,
) => {
  const ctrl = new AbortController();
  // Loud load shows the skeleton; quiet refresh keeps what is shown.
  if (!quiet) target.set({ status: 'loading' });
  return from(reader(ctrl.signal)).pipe(
    tap((data) => target.set({ status: 'ready', data })),
    catchError((error: unknown) => {
      if (!quiet && !isAbort(error))
        target.set({ status: 'error', message: errorMessage(error) });
      return EMPTY;
    }),
    finalize(() => ctrl.abort()),
  );
};

/** Reads one widget into its own slot. */
const readWidget = (store: Store, { widget, quiet }: Ask) => {
  switch (widget) {
    case 'finance':
      return run(store.finance, READERS.finance, quiet);
    case 'time':
      return run(store.time, READERS.time, quiet);
    case 'knowledge':
      return run(store.knowledge, READERS.knowledge, quiet);
    case 'notifications':
      return run(store.notifications, READERS.notifications, quiet);
    default: {
      const never: never = widget;
      throw new Error(`Unknown widget: ${String(never)}`);
    }
  }
};

/** Load and refresh per widget; a newer ask of one widget drops its older one. */
export const load = (store: Store, { ofType }: Bus) =>
  merge(
    ofType('[TRIGGER]_LOAD').pipe(
      map(({ widget }) => ({ widget, quiet: false })),
    ),
    ofType('[TRIGGER]_REFRESH').pipe(
      map(({ widget }) => ({ widget, quiet: true })),
    ),
  ).pipe(
    groupBy((ask) => ask.widget),
    mergeMap((lane) => lane.pipe(switchMap((ask) => readWidget(store, ask)))),
  );
