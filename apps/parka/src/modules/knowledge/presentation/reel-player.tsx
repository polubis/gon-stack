import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Check,
  CircleCheck,
  Copy,
  Film,
  RotateCcw,
  TriangleAlert,
  X,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  closeModal,
  openModal,
  useModalMounted,
  useModalStack,
} from '@/shared/router/modal-stack';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { neighbourLessons, resumeIndex } from '../domain/lessons';
import type { Reel, ReelId, TopicId } from '../domain/models';
import type { useContext } from './context';
import { Markdown } from './markdown';
import { reelPickerModal } from './modal-ids';
import { ReelMediaView } from './reel-media';
import { ReelPicker } from './reel-picker';

/** Drag distances (in CSS px) that count as a swipe, and where the axis locks. */
const SWIPE_X = 60;
const SWIPE_Y = 80;
const AXIS_LOCK = 10;

type Motion = 'next' | 'prev' | 'lesson-next' | 'lesson-prev' | 'none';

const ENTER: Record<Motion, string> = {
  next: 'animate-reel-next',
  prev: 'animate-reel-prev',
  'lesson-next': 'animate-lesson-next',
  'lesson-prev': 'animate-lesson-prev',
  none: '',
};

const NAV_BUTTON =
  'grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-hover disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';
const atEdge = (el: HTMLElement | null, edge: 'top' | 'bottom'): boolean =>
  !el ||
  (edge === 'top'
    ? el.scrollTop <= 1
    : el.scrollTop + el.clientHeight >= el.scrollHeight - 1);

const Segments = ({
  reels,
  index,
}: {
  reels: readonly Reel[];
  index: number;
}) => (
  <ol aria-hidden="true" className="flex gap-1">
    {reels.map((reel, at) => (
      <li
        key={reel.id}
        data-e2e={`knowledge:viewer-segment:${reel.id}`}
        className={cn(
          'h-1 flex-1 rounded-full transition-colors motion-reduce:transition-none',
          at === index
            ? 'bg-brand'
            : reel.done || at < index
              ? 'bg-brand-soft'
              : 'bg-track-strong',
        )}
      />
    ))}
  </ol>
);

const ViewerSkeleton = () => (
  <div
    data-e2e="knowledge:viewer-skeleton"
    aria-hidden="true"
    className="mx-auto flex h-full w-full max-w-2xl flex-col gap-4 px-4 py-4"
  >
    <Skeleton className="h-48 w-full rounded-2xl" />
    <Skeleton className="h-6 w-2/3" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-5/6" />
  </div>
);

/** The lesson as the player needs it: an id to ask reels for and a title. */
export type PlayerLesson = { id: TopicId; title: string };

/**
 * Where the player reads from. The app feeds it from the knowledge store, the
 * public preview from a shared tree; the player itself knows neither.
 */
export type ReelSource = {
  /** Reels of the lessons read so far. */
  reels: Readonly<Record<TopicId, readonly Reel[]>>;
  /** Lessons in study order; `keep` stays in even when it has no reels. */
  order: (keep: TopicId) => readonly PlayerLesson[];
  /** Asks for the reels of a lesson (again, on retry). */
  load: (id: TopicId) => void;
  /** Why reading the reels failed; `null` = it did not. */
  error: string | null;
  /** Marks a reel seen/unseen. Missing = read only: no progress is kept. */
  setProgress?: (id: ReelId, done: boolean) => void;
  /** Asks to reset the progress of a lesson. Missing = no reset button. */
  resetLesson?: (id: TopicId) => void;
  /** Shows a toast. Missing = no copy button. */
  notify?: ReturnType<typeof useContext>['notify'];
  /** Share link the reels are read through, so an exam saves for its visitor. Missing = own reels. */
  share?: { slug?: string; password?: string };
};

/**
 * Full-screen reels of one lesson. Swipe (or arrow keys, or the buttons)
 * left/right between reels; past the last reel a "lesson complete" card, and
 * down goes to the next lesson (up on the first reel, to the previous one).
 * A reel counts as done once it is on screen. Resumes at the first open reel.
 */
export const ReelPlayer = ({
  modal,
  lesson,
  source: {
    reels,
    order,
    load,
    error,
    setProgress,
    resetLesson,
    notify,
    share,
  },
}: {
  modal: string;
  lesson: PlayerLesson;
  source: ReelSource;
}) => {
  useModalMounted(modal);
  const stack = useModalStack();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [viewedId, setViewedId] = useState<TopicId>(lesson.id);
  const picker = reelPickerModal(viewedId);
  const pickerOpen = stack.includes(picker);
  const [position, setPosition] = useState<{
    topicId: TopicId;
    index: number;
  } | null>(null);
  const [motion, setMotion] = useState<Motion>('none');
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const gesture = useRef<{
    x: number;
    y: number;
    axis: 'x' | 'y' | null;
    id: number;
  } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const marked = useRef(new Set<string>());

  const lessons = order(viewedId);
  const viewed = lessons.find((t) => t.id === viewedId) ?? lesson;
  const own = reels[viewedId];
  const { prev, next } = neighbourLessons(lessons, viewedId);
  // Resume at the first reel not done; decided once per lesson, when its reels arrive.
  if (own && position?.topicId !== viewedId)
    setPosition({ topicId: viewedId, index: resumeIndex(own) });
  const total = own?.length ?? 0;
  const index =
    own && position?.topicId === viewedId
      ? Math.min(position.index, total)
      : null;
  const complete = index !== null && total > 0 && index >= total;
  const reel = own && index !== null ? own[index] : undefined;
  const failed = own === undefined && error !== null;

  // Reads the lesson (fresh signed links) whenever it changes.
  useEffect(() => {
    load(viewedId);
  }, [load, viewedId]);

  // A reel on screen is a reel seen. One request per reel, never a retry loop.
  useEffect(() => {
    if (!setProgress || !reel || reel.done || marked.current.has(reel.id))
      return;
    marked.current.add(reel.id);
    setProgress(reel.id, true);
  }, [reel, setProgress]);

  // Lesson reset from the end screen: start over at the first reel.
  if (setProgress && complete && total > 0 && own?.every((r) => !r.done)) {
    setMotion('prev');
    setPosition({ topicId: viewedId, index: 0 });
  }

  const goTo = (to: number, how: Motion) => {
    if (index === null || to < 0 || to > total || to === index) return;
    setMotion(how);
    setPosition({ topicId: viewedId, index: to });
  };
  const goReel = (delta: 1 | -1) =>
    goTo(index === null ? 0 : index + delta, delta === 1 ? 'next' : 'prev');
  const goLesson = (
    target: PlayerLesson | null,
    how: 'lesson-next' | 'lesson-prev',
  ) => {
    if (!target) return;
    setMotion(how);
    setViewedId(target.id);
  };
  const onLastReel = index !== null && index >= total - 1;
  const onFirstReel = index === 0 || total === 0;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const act = (run: () => void) => {
      event.preventDefault();
      run();
    };
    if (event.key === 'ArrowRight') act(() => goReel(1));
    else if (event.key === 'ArrowLeft') act(() => goReel(-1));
    else if (event.key === 'ArrowDown' && onLastReel && next) {
      if (atEdge(scroller.current, 'bottom'))
        act(() => goLesson(next, 'lesson-next'));
    } else if (event.key === 'ArrowUp' && onFirstReel && prev) {
      if (atEdge(scroller.current, 'top'))
        act(() => goLesson(prev, 'lesson-prev'));
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Swipe is a touch/pen gesture; a mouse drag must not turn pages on desktop.
    if (event.pointerType === 'mouse' || event.button !== 0 || !event.isPrimary)
      return;
    if (
      event.target instanceof Element &&
      event.target.closest(
        'a,button,video,pre,table,input,textarea,[data-no-swipe]',
      )
    )
      return;
    gesture.current = {
      x: event.clientX,
      y: event.clientY,
      axis: null,
      id: event.pointerId,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > AXIS_LOCK) {
      g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      // Vertical belongs to the reel's own scroll; only a pull past its edge
      // toward a neighbouring lesson is ours. Anything else: hands off.
      if (
        g.axis === 'y' &&
        !(dy > 0 && onLastReel && next && atEdge(scroller.current, 'bottom')) &&
        !(dy < 0 && onFirstReel && prev && atEdge(scroller.current, 'top'))
      ) {
        gesture.current = null;
        return;
      }
      // Capture only once it is a swipe, so a long press can still select text.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (g.axis === 'x') setDrag({ x: dx, y: 0 });
    else if (g.axis === 'y') setDrag({ x: 0, y: dy });
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    gesture.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (event.type === 'pointercancel') return;
    const dx = event.clientX - g.x;
    const dy = event.clientY - g.y;
    if (g.axis === 'x' && Math.abs(dx) >= SWIPE_X) goReel(dx < 0 ? 1 : -1);
    else if (g.axis === 'y' && Math.abs(dy) >= SWIPE_Y) {
      if (dy > 0 && onLastReel) goLesson(next, 'lesson-next');
      else if (dy < 0 && onFirstReel) goLesson(prev, 'lesson-prev');
    }
  };

  const status = complete
    ? 'Lekcja ukończona'
    : index !== null && total > 0
      ? `Rolka ${index + 1} z ${total}`
      : index !== null
        ? 'Brak rolek'
        : '';

  const copyReel = async () => {
    if (!reel || !notify) return;
    try {
      await navigator.clipboard.writeText(reel.body);
      setCopiedId(reel.id);
      notify({ tone: 'success', message: 'Skopiowano rolkę.' });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Nie udało się skopiować rolki',
        code: 'KNOWLEDGE_REEL_COPY_FAILED',
        description:
          error instanceof Error ? error.message : 'Schowek jest niedostępny.',
        retry: () => void copyReel(),
      });
    }
  };
  // The check mark lingers briefly (on that reel only), then the copy icon is back.
  useEffect(() => {
    if (!copiedId) return;
    const timer = setTimeout(() => setCopiedId(null), 1500);
    return () => clearTimeout(timer);
  }, [copiedId]);
  const copied = reel !== undefined && copiedId === reel.id;

  const resetLabel = complete
    ? 'Resetuj postęp lekcji'
    : 'Resetuj postęp rolki';
  const seen = own?.filter((r) => r.done).length ?? 0;

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) closeModal(modal);
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          ref={frame}
          data-e2e="knowledge:reel-viewer"
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            if (e.target instanceof HTMLElement) e.target.focus();
          }}
          className="fixed inset-0 z-(--z-modal) flex flex-col bg-surface text-ink focus:outline-none"
        >
          <header className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
            {own && total > 0 ? (
              <Segments reels={own} index={index ?? 0} />
            ) : (
              <Skeleton className="h-1 w-full rounded-full" />
            )}
            <div className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <Dialog.Title
                  data-e2e="knowledge:viewer-title"
                  className="truncate text-base font-semibold"
                >
                  {viewed.title}
                </Dialog.Title>
                <Dialog.Description className="text-xs text-ink-soft">
                  <span data-e2e="knowledge:viewer-status">{status}</span>
                </Dialog.Description>
              </div>
              {notify ? (
                <button
                  type="button"
                  aria-label="Kopiuj rolkę"
                  title="Kopiuj rolkę"
                  data-e2e="knowledge:viewer-copy"
                  disabled={complete || !reel}
                  onClick={copyReel}
                  className={cn(NAV_BUTTON, 'text-ink-soft')}
                >
                  {copied ? (
                    <Check
                      key="copied"
                      className="size-5 animate-copy-pop text-brand motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="size-5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
              {setProgress && resetLesson ? (
                <button
                  type="button"
                  aria-label={resetLabel}
                  title={resetLabel}
                  data-e2e="knowledge:viewer-reset"
                  disabled={!complete && !reel?.done}
                  onClick={() => {
                    if (complete) {
                      // Every reel is seen again once the reset is confirmed.
                      marked.current.clear();
                      resetLesson(viewedId);
                    } else if (reel) setProgress(reel.id, false);
                  }}
                  className={cn(NAV_BUTTON, 'text-ink-soft')}
                >
                  <RotateCcw className="size-5" aria-hidden="true" />
                </button>
              ) : null}
              <Dialog.Close
                data-e2e={`knowledge:modal-close:${modal}`}
                aria-label="Zamknij"
                className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <X className="size-5" aria-hidden="true" />
              </Dialog.Close>
            </div>
          </header>

          <p aria-live="polite" className="sr-only">
            {status}
          </p>

          <section
            aria-roledescription="carousel"
            aria-label={`Rolki: ${viewed.title}`}
            data-e2e="knowledge:viewer-stage"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            className="relative min-h-0 flex-1 touch-pan-y select-text overflow-hidden"
          >
            {failed ? (
              <div
                role="alert"
                data-e2e="knowledge:viewer-error"
                className="mx-auto mt-6 flex max-w-sm flex-col items-center gap-3 rounded-2xl border border-danger-line bg-danger-soft px-4 py-6 text-center"
              >
                <TriangleAlert
                  className="size-6 text-danger"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold">
                  Nie udało się wczytać rolek
                </h2>
                <p className="font-mono text-xs text-danger">
                  KNOWLEDGE_REELS_LOAD_FAILED
                </p>
                <p className="text-sm text-ink-soft">{error}</p>
                <div className="flex w-full gap-2">
                  <Button onClick={() => load(viewedId)}>
                    Spróbuj ponownie
                  </Button>
                  <Button variant="ghost" onClick={() => closeModal(modal)}>
                    Wróć
                  </Button>
                </div>
              </div>
            ) : index === null ? (
              <ViewerSkeleton />
            ) : (
              <div
                key={`${viewedId}:${index}`}
                ref={scroller}
                role="group"
                aria-roledescription="slide"
                aria-label={status}
                data-e2e={
                  complete
                    ? 'knowledge:viewer-complete'
                    : `knowledge:viewer-reel:${reel?.id ?? ''}`
                }
                style={
                  drag
                    ? { transform: `translate(${drag.x}px, ${drag.y}px)` }
                    : undefined
                }
                className={cn(
                  'mx-auto flex h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 motion-reduce:animate-none',
                  !drag && ENTER[motion],
                )}
              >
                {complete ? (
                  <div className="my-auto flex flex-col items-center gap-3 text-center">
                    <CircleCheck
                      className="size-14 text-brand"
                      aria-hidden="true"
                    />
                    <h2 className="text-xl font-semibold">Lekcja ukończona</h2>
                    <p className="text-sm text-ink-soft">
                      {setProgress
                        ? `${viewed.title}: ${seen} z ${total} rolek.`
                        : `${viewed.title}: ${total} rolek.`}
                    </p>
                    {next ? (
                      <Button
                        className="w-auto px-5 py-2.5"
                        data-e2e="knowledge:viewer-next-lesson-cta"
                        onClick={() => goLesson(next, 'lesson-next')}
                      >
                        <ChevronDown className="size-4" aria-hidden="true" />
                        Następna lekcja: {next.title}
                      </Button>
                    ) : (
                      <p className="text-sm font-medium">
                        To była ostatnia lekcja.
                      </p>
                    )}
                    {prev ? (
                      <Button
                        variant="ghost"
                        className="w-auto px-4 py-2"
                        data-e2e="knowledge:viewer-prev-lesson-cta"
                        onClick={() => goLesson(prev, 'lesson-prev')}
                      >
                        <ChevronUp className="size-4" aria-hidden="true" />
                        Poprzednia lekcja: {prev.title}
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      className="w-auto px-4 py-2"
                      onClick={() => goTo(0, 'prev')}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Powtórz lekcję
                    </Button>
                  </div>
                ) : reel ? (
                  <>
                    {reel.media ? (
                      <ReelMediaView
                        media={reel.media}
                        label={`Ilustracja do rolki ${index + 1}`}
                      />
                    ) : null}
                    <Markdown
                      source={reel.body}
                      exam={{ reelId: reel.id, ...share }}
                    />
                  </>
                ) : (
                  <EmptyState
                    data-e2e="knowledge:viewer-empty"
                    className="mx-auto my-auto w-full max-w-sm"
                    icon={Film}
                    title="Brak rolek"
                    description="Ta lekcja nie ma jeszcze żadnych rolek."
                    action={
                      <Button
                        className="w-auto px-4 py-2"
                        onClick={() => closeModal(modal)}
                      >
                        Wróć do tematów
                      </Button>
                    }
                  />
                )}
              </div>
            )}
          </section>

          <nav
            aria-label="Nawigacja po rolkach"
            className="mx-auto flex w-full max-w-2xl flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Poprzednia rolka"
                data-e2e="knowledge:viewer-prev"
                disabled={index === null || index === 0}
                onClick={() => goReel(-1)}
                className={NAV_BUTTON}
              >
                <ChevronLeft className="size-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Przejdź do rolki (${status})`}
                data-e2e="knowledge:viewer-jump"
                disabled={index === null || total === 0}
                onClick={() => openModal(picker)}
                className="min-h-11 rounded-full px-4 text-sm font-medium tabular-nums text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-30"
              >
                {status}
              </button>
              <button
                type="button"
                aria-label="Następna rolka"
                data-e2e="knowledge:viewer-next"
                disabled={index === null || complete || total === 0}
                onClick={() => goReel(1)}
                className={NAV_BUTTON}
              >
                <ChevronRight className="size-6" aria-hidden="true" />
              </button>
            </div>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
      {pickerOpen && own && index !== null ? (
        <ReelPicker
          modal={picker}
          reels={own}
          index={index}
          onClosed={() => frame.current?.focus()}
          onPick={(to) => {
            goTo(to, to > index ? 'next' : 'prev');
            closeModal(picker);
          }}
        />
      ) : null}
    </Dialog.Root>
  );
};
