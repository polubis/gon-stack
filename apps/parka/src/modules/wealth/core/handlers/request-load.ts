import { filter } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';

/** Sections ask on every mount; only the first ask (or a retry) reads. */
export const requestLoad = (store: Store, { ofType, forwardAs }: Bus) =>
  ofType('[TRIGGER]_LOAD').pipe(
    filter(() => !store.$ready.get() && !store.$loading.get()),
    forwardAs('[TASK]_LOAD'),
  );
