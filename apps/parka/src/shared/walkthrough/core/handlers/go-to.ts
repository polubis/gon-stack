import { tap } from 'rxjs';
import { showStep, type Store } from '../store';
import type { Bus } from '../bus';

export const goTo = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_GO_TO').pipe(
    tap(({ index }) => {
      showStep(store, index);
    }),
  );
