import {
  catchError,
  defer,
  EMPTY,
  exhaustMap,
  finalize,
  from,
  of,
  takeUntil,
  tap,
  timeout,
} from 'rxjs';
import type { Store } from '../store';
import type { Bus } from '../bus';
import { toCsvFile } from '../../domain/files';
import type { Format } from '../../domain/models';
import { download } from '../../integration/download';
import { fetchPdfFile } from '../../integration/repository';

const PDF_TIMEOUT_MS = 60_000;

export const exportData = (store: Store, { ofType }: Bus) => {
  const file = (format: Format, signal: AbortSignal) => {
    switch (format) {
      case 'csv':
        return of(toCsvFile(store.$expenses.get(), store.$categories.get()));
      case 'pdf':
        return from(fetchPdfFile(signal)).pipe(timeout(PDF_TIMEOUT_MS));
      default: {
        const unreachable: never = format;
        return unreachable;
      }
    }
  };

  return ofType('[TRIGGER]_EXPORT').pipe(
    // A second click while the file is made changes nothing.
    exhaustMap(({ format }) => {
      const ctrl = new AbortController();
      store.$export.set({ status: 'exporting' });

      return defer(() => file(format, ctrl.signal)).pipe(
        tap((ready) => {
          download(ready);
          store.$export.set({ status: 'done' });
        }),
        // Picking another format drops a file still on its way.
        takeUntil(ofType('[TRIGGER]_RESET_EXPORT')),
        catchError((error) => {
          store.$export.set({
            status: 'failed',
            format,
            reason: error instanceof Error ? error.message : '',
          });
          return EMPTY;
        }),
        finalize(() => ctrl.abort()),
      );
    }),
  );
};

export const resetExport = (store: Store, { ofType }: Bus) =>
  ofType('[TRIGGER]_RESET_EXPORT').pipe(tap(() => store.$export.reset()));
