import { catchError, EMPTY, filter, from, map, of, switchMap, tap } from 'rxjs';
import { openShare } from '../../integration/repository';
import { viewOf, type View } from '../../domain/view';
import type { Bus } from '../bus';
import type { Store } from '../store';

/** One read of the link; the answer, or a failure, becomes the view. */
const read = (store: Store, bus: Bus, password?: string) =>
  store.slug
    ? from(openShare(store.slug, password)).pipe(
        map((result) => viewOf(result, Date.now())),
        catchError(() => of<View>({ status: 'failed' })),
        tap((view) => {
          store.$view.set(view);
          if (view.status !== 'ready') return;
          bus.emit('[TRIGGER]_LOAD_PROGRESS');
          bus.emit('[TRIGGER]_LOAD_RATINGS');
        }),
      )
    : EMPTY;

/** The first read of a visit; asked again by a re-render, it does nothing. */
export const open = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_OPEN').pipe(
    filter(() => !store.$opened.get()),
    tap(() => store.$opened.set(true)),
    switchMap(() => read(store, bus)),
  );

export const retry = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_RETRY').pipe(
    tap(() => store.$view.set({ status: 'loading' })),
    switchMap(() => read(store, bus)),
  );

export const submitPassword = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_SUBMIT_PASSWORD').pipe(
    tap(({ password }) => {
      store.$password.set(password);
      store.$view.set({ status: 'password', wrong: false, busy: true });
    }),
    switchMap(({ password }) => read(store, bus, password)),
  );
