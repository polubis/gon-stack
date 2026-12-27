import { tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';

export const togglePause = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_TOGGLE_PAUSE').pipe(
    tap(() => {
      store.$isPaused.set(!store.$isPaused.get());
    }),
  );
