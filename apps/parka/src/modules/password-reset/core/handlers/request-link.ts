import { exhaustMap } from 'rxjs';
import type { Bus } from '../bus';
import type { Store } from '../store';
import { requestLink as request } from '../../integration/repository';
import { run } from './run';

export const requestLink = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_REQUEST_LINK').pipe(
    exhaustMap(({ email }) => run(store, () => request(email))),
  );
