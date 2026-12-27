import { tap } from 'rxjs';
import { showStep, type Store } from '../store';
import type { Bus } from '../bus';

export const prev = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_PREV').pipe(
    tap(() => {
      showStep(store, store.$activeStepIndex.get() - 1);
    }),
  );
