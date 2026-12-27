import { tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';

export const replay = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_REPLAY').pipe(
    tap(() => {
      store.$replays.set(store.$replays.get() + 1);
      store.$isPaused.set(false);
    }),
  );
