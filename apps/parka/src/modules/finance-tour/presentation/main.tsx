import { lazy, Suspense, useEffect, useEffectEvent, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Toast, type ToastNotice } from '@/shared/ui/toast';
import {
  closeModalThen,
  openModal,
  useModalMounted,
  useModalStack,
} from '@/shared/router/modal-stack';
import { navigateTo } from '@/shared/router/navigation';
import { Skeleton } from '@/shared/ui/skeleton';
import { OPEN_TOUR_EVENT } from '@/shared/walkthrough/configuration/constraints';
import type { WalkthroughOutcome } from '@/shared/walkthrough/domain/models';
import { ERROR_CODES, TOUR_MODAL } from '../configuration/constraints';
import { fetchOutcome, saveOutcome } from '../integration/repository';

/** The demo and its scenes load only once the tour opens. */
const Demo = lazy(() =>
  import('./demo').then(({ Demo }) => ({ default: Demo })),
);

/** `checking` until the server answers; `due` = never finished, show it. */
type Status = 'checking' | 'due' | 'done';

const noop = () => {};

const isTourInUrl = (): boolean =>
  new URLSearchParams(window.location.search)
    .getAll('modal')
    .includes(TOUR_MODAL);

type Finish = (outcome: WalkthroughOutcome, exitHref?: string) => void;

const TourDialog = ({ onFinish }: { onFinish: Finish }) => {
  useModalMounted(TOUR_MODAL);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onFinish('skipped');
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-(--z-modal) bg-overlay" />
        <Dialog.Content
          data-e2e="finance-tour:dialog"
          aria-describedby={undefined}
          // The demo focuses "next" itself once loaded: Enter walks the tour.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          className="fixed inset-x-4 bottom-[calc(var(--kb-inset,0rem)+1rem)] z-(--z-modal) mx-auto flex max-h-[calc(100dvh-var(--kb-inset,0rem)-2rem)] max-w-md animate-view-enter md:max-w-lg xl:max-w-xl flex-col overflow-y-auto scroll-in-radius rounded-4xl border border-line bg-card py-5 modal-px-5 shadow-popover focus:outline-none motion-reduce:animate-none lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <Dialog.Title className="text-xs font-semibold tracking-wide text-brand-dark uppercase">
              Przewodnik po Parce
            </Dialog.Title>
            <Dialog.Close
              data-e2e="finance-tour:close"
              aria-label="Wyłącz przewodnik"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Suspense
            fallback={
              // Mimics the demo: chapters, scene, caption, controls.
              <div className="flex flex-col items-center gap-3">
                <Skeleton className="h-8 w-full rounded-full" />
                <Skeleton className="h-64 w-full rounded-2xl md:h-72" />
                <Skeleton className="h-7 w-1/2" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-11 w-full rounded-full" />
              </div>
            }
          >
            <Demo onFinish={onFinish} />
          </Suspense>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

/**
 * Tour of the app modules. Opens by itself once per account (again after the
 * saved choice expires), or by hand from the account menu:
 * finishing, skipping or closing it in any way (X, Esc, Back) ends it for
 * good. Any doubt (no answer, error) keeps it closed.
 */
export const Main = () => {
  const [status, setStatus] = useState<Status>('checking');
  const [notice, setNotice] = useState<ToastNotice | null>(null);
  const stack = useModalStack();
  const isOpen = stack.includes(TOUR_MODAL);

  useEffect(() => {
    const controller = new AbortController();
    fetchOutcome(controller.signal)
      .then((outcome) =>
        setStatus((now) =>
          now !== 'checking' ? now : outcome === null ? 'due' : 'done',
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus((now) => (now === 'checking' ? 'done' : now));
      });
    return () => controller.abort();
  }, []);

  // Manual launch (account menu): same tour, shown whatever was saved.
  useEffect(() => {
    const open = () => setStatus('due');
    window.addEventListener(OPEN_TOUR_EVENT, open);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, open);
  }, []);

  const persist = (outcome: WalkthroughOutcome) => {
    saveOutcome(outcome).catch((error: unknown) =>
      setNotice({
        tone: 'error',
        title: 'Nie udało się zapisać przewodnika',
        code: ERROR_CODES.save,
        description:
          error instanceof Error ? error.message : 'Spróbuj ponownie.',
        retry: () => persist(outcome),
      }),
    );
  };

  // Optimistic: the tour is gone at once, the save follows. "Spróbuj"
  // opens its feature once the tour left the URL (Back is async).
  const finish: Finish = (outcome, exitHref) => {
    setStatus('done');
    persist(outcome);
    closeModalThen(TOUR_MODAL, exitHref ? () => navigateTo(exitHref) : noop);
  };

  // Back closed it: same as turning it off.
  const onHistoryChange = useEffectEvent(() => {
    if (status === 'due' && !isTourInUrl()) {
      setStatus('done');
      persist('skipped');
    }
  });

  useEffect(() => {
    if (status !== 'due') return;
    openModal(TOUR_MODAL);
    window.addEventListener('popstate', onHistoryChange);
    return () => window.removeEventListener('popstate', onHistoryChange);
  }, [status]);

  // A stale `?modal=tour` of a finished tour must not linger in the URL.
  useEffect(() => {
    if (status === 'done' && isOpen) closeModalThen(TOUR_MODAL, noop);
  }, [status, isOpen]);

  return (
    <>
      {status === 'due' && isOpen ? <TourDialog onFinish={finish} /> : null}
      {notice ? (
        <Toast
          data-e2e="finance-tour:toast"
          notice={notice}
          onClose={() => setNotice(null)}
        />
      ) : null}
    </>
  );
};
