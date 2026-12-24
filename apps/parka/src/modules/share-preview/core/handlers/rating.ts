import { catchError, concatMap, from, map, of, switchMap, tap } from 'rxjs';
import type { ReelId } from '@/modules/knowledge/domain/models';
import { ERROR_CODES } from '../../configuration/constraints';
import { reelsOf } from '../../domain/lessons';
import { saveFailure } from '../../domain/notice';
import { withRating } from '../../domain/rating';
import {
  ProgressRefused,
  readRatings,
  saveRating,
} from '../../integration/repository';
import type { Bus } from '../bus';
import type { Store } from '../store';

/** Failure ids are negative, so they never repeat one of the progress toasts. */
let notices = 0;

export const loadRatings = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_LOAD_RATINGS').pipe(
    switchMap(() => {
      const view = store.$view.get();
      if (view.status !== 'ready') return of(null);
      const reelIds = Object.values(reelsOf(view.tree))
        .flat()
        .map((reel) => reel.id);
      return from(readRatings(reelIds)).pipe(
        // A rating given while this read was on its way wins over it.
        tap((ratings) =>
          store.$ratings.set({ ...ratings, ...store.$ratings.get() }),
        ),
        catchError(() => {
          store.$notice.set({
            id: --notices,
            tone: 'error',
            title: 'Nie udało się wczytać ocen',
            code: ERROR_CODES.ratingLoad,
            description: saveFailure(null),
            retry: () => bus.emit('[TRIGGER]_LOAD_RATINGS'),
          });
          return of(null);
        }),
      );
    }),
  );

/** The rating shows at once; a refused save takes it back and says why. */
export const rate = (store: Store, bus: Bus) =>
  bus.ofType('[TRIGGER]_RATE').pipe(
    map(({ reelId, category }) => {
      const previous = store.$ratings.get()[reelId as ReelId];
      store.$ratings.set(withRating(store.$ratings.get(), reelId, category));
      return { reelId, category, previous };
    }),
    // One at a time, so quick changes of a reel reach the server in order.
    concatMap(({ reelId, category, previous }) =>
      from(
        saveRating({
          reelId,
          category,
          slug: store.slug ?? '',
          password: store.$password.get() ?? undefined,
        }),
      ).pipe(
        catchError((error: unknown) => {
          const current = store.$ratings.get();
          // A later rating of this reel wins over taking this one back.
          if (current[reelId as ReelId] === category)
            store.$ratings.set(withRating(current, reelId, previous));
          store.$notice.set({
            id: --notices,
            tone: 'error',
            title: 'Nie udało się zapisać oceny',
            code: ERROR_CODES.ratingSave,
            description: saveFailure(
              error instanceof ProgressRefused ? error.status : null,
            ),
            retry: () => bus.emit('[TRIGGER]_RATE', { reelId, category }),
          });
          return of(undefined);
        }),
      ),
    ),
  );
