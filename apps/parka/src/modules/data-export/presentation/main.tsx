import { useEffect, useState } from 'react';
import { Check, FileDown, FileText, Receipt } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { ErrorBoundary } from '@repo/react-kit/error-boundary';
import { APP_ROUTER } from '@/shared/router/routes';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Card, ScreenHeader } from '@/shared/ui/layout';
import { ErrorState } from '@/shared/ui/error-state';
import { Toast, type ToastNotice } from '@/shared/ui/toast';
import { LoadingBanner } from '@/shared/ui/loading-banner';
import {
  ERROR_CODES,
  FORMATS,
  FORMAT_HINTS,
} from '../configuration/constraints';
import { toFile, toRows } from './selectors';
import type { Format } from '../domain/models';
import { Provider, useContext } from './context';
import { ExportSkeleton } from './skeleton';
import { download } from './download';

const DataExportView = () => {
  const ctx = useContext();
  const expenses = ctx.useExpenses();
  const categories = ctx.useCategories();
  const error = ctx.useError();
  const initializing = ctx.useInitializing();
  const isLoading = ctx.useIsLoading();
  const [format, setFormat] = useState<Format>('csv');
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<ToastNotice | null>(null);

  useEffect(() => {
    ctx.load();
  }, [ctx]);

  const isEmpty = !initializing && error === null && expenses.length === 0;
  const ready = !initializing && error === null && !isEmpty;

  const exportNow = () => {
    setFailure(null);
    try {
      download(toFile(format, toRows(expenses, categories)));
      setDone(true);
    } catch (e) {
      setDone(false);
      setFailure({
        tone: 'error',
        title: 'Nie udało się pobrać pliku',
        code: ERROR_CODES.download,
        description:
          e instanceof Error && e.message ? e.message : 'Spróbuj ponownie.',
        retry: exportNow,
      });
    }
  };

  return (
    <div
      data-e2e="data-export:main"
      className="relative flex flex-1 animate-view-enter flex-col motion-reduce:animate-none"
    >
      <LoadingBanner active={isLoading && !initializing} />
      <div className="px-gutter-inset">
        <ScreenHeader title="Eksport danych" backHref={APP_ROUTER.privacy()} />
      </div>
      <main className="flex flex-1 flex-col gap-4 px-gutter pb-6 pt-2 md:gap-6">
        <p className="max-w-3xl text-sm text-ink-soft md:text-base">
          Pobierz swoje dane finansowe w formacie CSV lub PDF. Masz pełną
          kontrolę nad danymi i możesz je usunąć w każdej chwili.
        </p>

        {error ? (
          <ErrorState
            data-e2e="data-export:load-error"
            title="Nie udało się wczytać danych do eksportu"
            code={ERROR_CODES.load}
            description={error}
            onRetry={ctx.load}
            backHref={APP_ROUTER.privacy()}
          />
        ) : null}

        {isEmpty ? (
          <EmptyState
            data-e2e="data-export:empty"
            icon={Receipt}
            title="Brak danych do eksportu"
            description="Dodaj pierwszy wydatek, aby pobrać swoje dane."
            action={
              <Button className="w-auto px-3 py-2" href={APP_ROUTER.finance()}>
                Dodaj wydatek
              </Button>
            }
          />
        ) : null}

        {initializing ? <ExportSkeleton /> : null}

        {ready ? (
          <>
            <fieldset className="grid gap-2 md:max-w-2xl md:grid-cols-2 md:gap-4">
              <legend className="mb-2 text-sm font-semibold">
                Format ({expenses.length}{' '}
                {expenses.length === 1 ? 'wydatek' : 'wydatków'})
              </legend>
              {FORMATS.map((f) => (
                <Card
                  as="label"
                  key={f}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center gap-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand',
                    f === format && 'border-brand ring-2 ring-brand',
                  )}
                >
                  <input
                    type="radio"
                    name="format"
                    value={f}
                    checked={f === format}
                    className="size-6 shrink-0 accent-brand"
                    data-e2e={`data-export:format:${f}`}
                    onChange={() => {
                      setFormat(f);
                      setDone(false);
                    }}
                  />
                  {f === 'csv' ? (
                    <FileText
                      className="h-5 w-5 text-brand"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileDown
                      className="h-5 w-5 text-brand"
                      aria-hidden="true"
                    />
                  )}
                  <span className="flex flex-col">
                    <span className="text-sm font-medium uppercase">{f}</span>
                    <span className="text-xs text-ink-soft">
                      {FORMAT_HINTS[f]}
                    </span>
                  </span>
                </Card>
              ))}
            </fieldset>

            <Button
              data-e2e="data-export:run"
              className="md:max-w-xs"
              onClick={exportNow}
            >
              Eksportuj
            </Button>

            <p
              role="status"
              className="inline-flex min-h-6 items-center gap-2 text-sm font-medium text-brand-dark"
              data-e2e="data-export:done"
            >
              {done ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" /> Plik został
                  pobrany.
                </>
              ) : null}
            </p>
          </>
        ) : null}
      </main>

      {failure ? (
        <Toast
          data-e2e="data-export:toast"
          notice={failure}
          onClose={() => setFailure(null)}
        />
      ) : null}
    </div>
  );
};

export const Main = () => (
  <ErrorBoundary
    fallback={({ error, reset }) => (
      <ErrorState
        title="Wystąpił błąd widoku eksportu"
        code={ERROR_CODES.render}
        description={error.message}
        onRetry={reset}
        backHref={APP_ROUTER.privacy()}
      />
    )}
  >
    <Provider>
      <DataExportView />
    </Provider>
  </ErrorBoundary>
);
