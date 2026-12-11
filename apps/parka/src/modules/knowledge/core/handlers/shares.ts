import {
  catchError,
  concatMap,
  EMPTY,
  filter,
  from,
  switchMap,
  tap,
} from 'rxjs';
import { errorMessage } from '@/shared/errors/error-message';
import { shareFromInput } from '../../domain/shares';
import {
  fetchShares,
  postShare,
  putShare,
  removeShare,
  ShareRequestError,
} from '../../integration/shares-repository';
import { notify } from '../actions/notify';
import type { Bus } from '../bus';
import type { Store } from '../store';

const SLUG_TAKEN = 'conflict';

const isSlugTaken = (error: unknown): boolean =>
  error instanceof ShareRequestError && error.type === SLUG_TAKEN;

const failure = (
  store: Store,
  error: unknown,
  { title, code, retry }: { title: string; code: string; retry?: () => void },
) =>
  notify(store, {
    tone: 'error',
    title,
    code,
    description: errorMessage(error),
    retry,
  });

/** Reads the links when first asked for, or again when forced (retry). */
export const loadShares = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_LOAD_SHARES').pipe(
    filter(({ force }) => force || store.$sharesStatus.get() === 'idle'),
    tap(() => store.$sharesStatus.set('loading')),
    switchMap(() =>
      from(fetchShares()).pipe(
        tap((shares) => {
          store.$shares.set(shares);
          store.$sharesStatus.set('ready');
        }),
        catchError(() => {
          store.$sharesStatus.set('error');
          return EMPTY;
        }),
      ),
    ),
  );

export const createShare = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_CREATE_SHARE').pipe(
    tap(({ id, input }) =>
      store.$shares.set([shareFromInput(input, id), ...store.$shares.get()]),
    ),
    concatMap(({ id, input }) =>
      from(postShare(input)).pipe(
        tap((saved) => {
          store.$shares.set(
            store.$shares.get().map((s) => (s.id === id ? saved : s)),
          );
          notify(store, { tone: 'success', message: 'Dodano link.' });
        }),
        catchError((error: unknown) => {
          store.$shares.set(store.$shares.get().filter((s) => s.id !== id));
          const taken = isSlugTaken(error);
          failure(store, error, {
            title: taken
              ? 'Ten adres jest już zajęty'
              : 'Nie udało się dodać linku',
            code: taken
              ? 'KNOWLEDGE_SHARE_SLUG_TAKEN'
              : 'KNOWLEDGE_SHARE_CREATE_FAILED',
            retry: taken
              ? undefined
              : () => bus.emit('[TRIGGER]_CREATE_SHARE', { id, input }),
          });
          if (taken) store.$shareDraft.set({ shareId: null, input });
          return EMPTY;
        }),
      ),
    ),
  );

export const updateShare = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_UPDATE_SHARE').pipe(
    concatMap(({ id, input }) => {
      const previous = store.$shares.get().find((s) => s.id === id);
      store.$shares.set(
        store.$shares
          .get()
          .map((s) => (s.id === id ? shareFromInput(input, id, s) : s)),
      );
      return from(putShare(id, input)).pipe(
        tap((saved) => {
          store.$shares.set(
            store.$shares.get().map((s) => (s.id === id ? saved : s)),
          );
          notify(store, { tone: 'success', message: 'Zapisano link.' });
        }),
        catchError((error: unknown) => {
          if (previous)
            store.$shares.set(
              store.$shares.get().map((s) => (s.id === id ? previous : s)),
            );
          const taken = isSlugTaken(error);
          failure(store, error, {
            title: taken
              ? 'Ten adres jest już zajęty'
              : 'Nie udało się zapisać linku',
            code: taken
              ? 'KNOWLEDGE_SHARE_SLUG_TAKEN'
              : 'KNOWLEDGE_SHARE_UPDATE_FAILED',
            retry: taken
              ? undefined
              : () => bus.emit('[TRIGGER]_UPDATE_SHARE', { id, input }),
          });
          if (taken) store.$shareDraft.set({ shareId: id, input });
          return EMPTY;
        }),
      );
    }),
  );

export const deleteShare = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_DELETE_SHARE').pipe(
    concatMap(({ id }) => {
      const list = store.$shares.get();
      const at = list.findIndex((s) => s.id === id);
      const previous = list[at];
      store.$shares.set(list.filter((s) => s.id !== id));
      return from(removeShare(id)).pipe(
        tap(() =>
          notify(store, { tone: 'success', message: 'Usunięto link.' }),
        ),
        catchError((error: unknown) => {
          // Back to where it was, so the list does not jump.
          if (previous) {
            const rest = store.$shares.get();
            store.$shares.set([
              ...rest.slice(0, at),
              previous,
              ...rest.slice(at),
            ]);
          }
          failure(store, error, {
            title: 'Nie udało się usunąć linku',
            code: 'KNOWLEDGE_SHARE_DELETE_FAILED',
            retry: () => bus.emit('[TRIGGER]_DELETE_SHARE', { id }),
          });
          return EMPTY;
        }),
      );
    }),
  );

export const clearShareDraft = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_CLEAR_SHARE_DRAFT').pipe(
    tap(() => store.$shareDraft.reset()),
  );
