import { tap } from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';

/** "Spróbuj": the walkthrough counts as seen, the caller opens the feature. */
export const tryStep = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_TRY').pipe(
    tap(() => {
      const href = store.$activeStep.get()?.tryHref;
      if (!href) return;
      store.$exitHref.set(href);
      store.$outcome.set('completed');
    }),
  );
