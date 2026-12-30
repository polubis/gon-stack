import { useId, type ComponentProps, type ReactNode } from 'react';
import { CalendarDays, CircleCheck } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { dayLabel } from '@/shared/date/date';
import { ProgressBar } from '@/shared/ui/controls';
import { LIST_BLEED, type ListBleed } from '@/shared/ui/list-bleed';
import { progressLabel, topicFill } from '../domain/learning';
import { NewBadge } from './new-badge';

/** The ids of the two places that list lessons. */
type OpenE2eId =
  `knowledge:topic-play:${string}` | `share-preview:open:${string}`;

type Lesson = {
  title: string;
  reelCount: number;
  doneCount: number;
  studyDay: string | null;
};

/**
 * One lesson line, the same in the app and in a shared link: number in its
 * catalog, title, `x/y` reels and a progress bar. `actions` sits after it.
 */
export const LessonRow = ({
  lesson,
  number,
  isNew,
  description,
  openPrefix,
  open,
  progressE2e,
  actions,
  bleed,
  className,
  ...props
}: Omit<ComponentProps<'li'>, 'children'> & {
  lesson: Lesson;
  number: number | undefined;
  isNew: boolean;
  /** Line under the title, for readers who cannot open the lesson's form. */
  description?: string;
  /** Read before the row's own text in the button's name; not shown. */
  openPrefix?: string;
  /** The button that starts the lesson. */
  open: ComponentProps<'button'> & { 'data-e2e': OpenE2eId };
  progressE2e?: `share-preview:topic-progress:${string}`;
  actions?: ReactNode;
  bleed: ListBleed;
}) => {
  const metaId = useId();
  const done = lesson.reelCount > 0 && lesson.doneCount === lesson.reelCount;
  return (
    <li
      {...props}
      className={cn(
        'flex items-center gap-1 border-b border-line last:border-b-0',
        LIST_BLEED[bleed].row,
        className,
      )}
    >
      <button
        type="button"
        disabled={lesson.reelCount === 0}
        aria-describedby={metaId}
        {...open}
        className="flex min-w-0 flex-1 items-start gap-3 py-2 text-left hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default disabled:hover:bg-transparent"
      >
        <span
          aria-hidden="true"
          className="mt-0.5 grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-brand-soft px-1 text-xs font-semibold tabular-nums text-brand"
        >
          {number}
        </span>
        {openPrefix ? <span className="sr-only">{openPrefix}</span> : null}{' '}
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-start gap-2">
            <span className="min-w-0 flex-1 break-words text-sm font-medium">
              {lesson.title}
            </span>{' '}
            {isNew ? <NewBadge /> : null}
          </span>{' '}
          {description ? (
            <span className="truncate text-xs text-ink-soft">
              {description}
            </span>
          ) : null}{' '}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
            <span
              data-e2e={progressE2e}
              className={cn(
                'inline-flex items-center gap-1 font-medium tabular-nums',
                done ? 'text-brand' : 'text-ink',
              )}
            >
              {done ? (
                <CircleCheck className="size-3" aria-hidden="true" />
              ) : null}
              {progressLabel(lesson)} rolek
            </span>{' '}
            {lesson.studyDay ? (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" aria-hidden="true" />
                <time dateTime={lesson.studyDay}>
                  {dayLabel(lesson.studyDay)}
                </time>
              </span>
            ) : null}
          </span>
          {/* Repeats the count above; its label must not join the button name (WCAG 2.5.3). */}
          <span aria-hidden="true">
            <ProgressBar
              pct={topicFill(lesson) * 100}
              label={`Postęp tematu: ${lesson.title}`}
            />
          </span>
        </span>
      </button>
      <span id={metaId} hidden>
        {[`Numer ${number}`, isNew ? 'nowe' : null].filter(Boolean).join(', ')}
      </span>
      {actions}
    </li>
  );
};
