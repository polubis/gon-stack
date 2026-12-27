import { catchError, concatMap, from, map, of, switchMap, tap } from 'rxjs';
import type { ReelId, TopicId } from '@/modules/knowledge/domain/models';
import { ERROR_CODES } from '../../configuration/constraints';
import { reelsOf } from '../../domain/lessons';
import { saveFailure } from '../../domain/notice';
import { withMark } from '../../domain/progress';
import {
  ProgressRefused,
  readProgress,
  saveProgress,
} from '../../integration/repository';
import type { Bus } from '../bus';
import type { Store } from '../store';

export const loadProgress = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_LOAD_PROGRESS').pipe(
    switchMap(() => {
      const view = store.$view.get();
      if (view.status !== 'ready') return of(null);
      store.$progress.set({ ...store.$progress.get(), status: 'loading' });
      const reelIds = Object.values(reelsOf(view.tree))
        .flat()
        .map((reel) => reel.id);
      return from(readProgress(reelIds)).pipe(
        tap(({ done, savedTo }) =>
          store.$progress.set({
            status: 'ready',
            done: new Set(done as ReelId[]),
            savedTo,
          }),
        ),
        catchError(() => {
          store.$progress.set({ ...store.$progress.get(), status: 'failed' });
          return of(null);
        }),
      );
    }),
  );

/** The mark shows at once; a refused save takes it back and says why. */
export const setProgress = (store: Store, bus: Bus) => {
  let notices = 0;
  return bus.ofType('[TRIGGER]_SET_PROGRESS').pipe(
    tap(({ reelId, done }) =>
      store.$progress.set(withMark(store.$progress.get(), reelId, done)),
    ),
    // One at a time, so quick toggles of a reel reach the server in order.
    concatMap(({ reelId, done }) =>
      from(
        saveProgress({
          reelId,
          done,
          slug: store.slug ?? '',
          password: store.$password.get() ?? undefined,
        }),
      ).pipe(
        map((savedTo) =>
          store.$progress.set({ ...store.$progress.get(), savedTo }),
        ),
        catchError((error: unknown) => {
          const current = store.$progress.get();
          // A later toggle of this reel wins over taking this one back.
          if (current.done.has(reelId) === done)
            store.$progress.set(withMark(current, reelId, !done));
          store.$notice.set({
            id: ++notices,
            tone: 'error',
            title: 'Nie udało się zapisać postępu',
            code: ERROR_CODES.progressSave,
            description: saveFailure(
              error instanceof ProgressRefused ? error.status : null,
            ),
            retry: () => bus.emit('[TRIGGER]_SET_PROGRESS', { reelId, done }),
          });
          return of(undefined);
        }),
      ),
    ),
  );
};

/** Every unread reel of the lesson is marked, each one saved like a single mark. */
export const completeLesson = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_COMPLETE_LESSON').pipe(
    tap(({ topicId }) => {
      const view = store.$view.get();
      if (view.status !== 'ready') return;
      reelsOf(view.tree, store.$progress.get().done)
        [topicId as TopicId]?.filter((reel) => !reel.done)
        .forEach((reel) =>
          bus.emit('[TRIGGER]_SET_PROGRESS', { reelId: reel.id, done: true }),
        );
    }),
  );

export const dismissNotice = (store: Store, bus: Bus) =>
  bus
    .ofType('[TRIGGER]_DISMISS_NOTICE')
    .pipe(tap(() => store.$notice.set(null)));
