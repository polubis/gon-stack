import { exhaustMap } from 'rxjs';
import type { Bus } from '../bus';
import type { Store } from '../store';
import { savePassword as save } from '../../integration/repository';
import { run } from './run';

export const savePassword = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_SAVE_PASSWORD').pipe(
    exhaustMap(({ tokenHash, password }) =>
      run(store, () => save(tokenHash, password)),
    ),
  );
