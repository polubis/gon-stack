import {
  ChevronLeft,
  ChevronRight,
  CheckCheck,
  CircleCheck,
  FolderTree,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { Button } from '@/shared/ui/controls';
import { lessonsAround, type OutlineLesson } from '../domain/lessons';
import type { TopicId } from '../domain/models';

type Mark = 'current' | 'next' | 'prev' | null;

const MARK: Record<Exclude<Mark, null>, string> = {
  current: 'Ta lekcja',
  next: 'Następna',
  prev: 'Poprzednia',
};

const Row = ({
  lesson,
  mark,
  tracked,
  onGo,
}: {
  lesson: OutlineLesson;
  mark: Mark;
  /** Progress is kept: count the finished reels. */
  tracked: boolean;
  onGo: (lesson: OutlineLesson) => void;
}) => {
  const { reelCount, doneCount } = lesson;
  const done = tracked && reelCount > 0 && doneCount >= reelCount;
  const content = (
    <>
      <span className="min-w-0 flex-1">
        {mark ? (
          <span className="block text-xs font-semibold text-brand">
            {MARK[mark]}
          </span>
        ) : null}
        <span className="block break-words text-sm font-semibold">
          {lesson.title}
        </span>
      </span>
      <span
        className={cn(
          'flex shrink-0 items-center gap-1 text-xs',
          done ? 'font-semibold text-brand' : 'text-ink-soft',
        )}
      >
        {done ? <CircleCheck className="size-4" aria-hidden="true" /> : null}
        {tracked && doneCount > 0 ? `${doneCount} z ` : null}
        {reelCount} rolek
      </span>
    </>
  );
  const card =
    'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left';
  return (
    <li>
      {mark === 'current' ? (
        <div aria-current="step" className={cn(card, 'border-brand bg-card')}>
          {content}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onGo(lesson)}
          className={cn(
            card,
            'border-line bg-card transition-colors hover:bg-hover-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          )}
        >
          {content}
          <ChevronRight
            className="size-4 shrink-0 text-ink-soft"
            aria-hidden="true"
          />
        </button>
      )}
    </li>
  );
};

/**
 * Screen after the last reel: on to the previous or next lesson, and the
 * lessons around this one, grouped by catalog like a shared link shows them.
 */
export const LessonEnd = ({
  lessons,
  lessonId,
  title,
  total,
  seen,
  prev,
  next,
  onGo,
  onRepeat,
  onCompleteAll,
}: {
  lessons: readonly OutlineLesson[];
  lessonId: TopicId;
  title: string;
  total: number;
  /** Finished reels; `null` = no progress is kept. */
  seen: number | null;
  prev: OutlineLesson | null;
  next: OutlineLesson | null;
  onGo: (lesson: OutlineLesson) => void;
  onRepeat: () => void;
  /** Missing = nothing left to mark. */
  onCompleteAll?: () => void;
}) => {
  const markOf = (id: TopicId): Mark =>
    id === lessonId
      ? 'current'
      : id === next?.id
        ? 'next'
        : id === prev?.id
          ? 'prev'
          : null;
  return (
    <div className="my-auto flex w-full flex-col items-center gap-3 text-center">
      <CircleCheck className="size-14 shrink-0 text-brand" aria-hidden="true" />
      <h2 className="text-xl font-semibold">Lekcja ukończona</h2>
      <p className="text-sm text-ink-soft">
        {seen === null
          ? `${title}: ${total} rolek.`
          : `${title}: ${seen} z ${total} rolek.`}
      </p>
      {onCompleteAll ? (
        <Button
          variant="ghost"
          className="py-2.5"
          data-e2e="knowledge:viewer-complete-all"
          onClick={onCompleteAll}
        >
          <CheckCheck className="size-4" aria-hidden="true" />
          Oznacz wszystkie jako przeczytane
        </Button>
      ) : null}
      <div className="flex w-full gap-2">
        {prev ? (
          <Button
            variant="ghost"
            className="flex-1 px-2 py-2.5"
            data-e2e="knowledge:viewer-prev-lesson-cta"
            onClick={() => onGo(prev)}
          >
            <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
            Poprzednia lekcja
          </Button>
        ) : null}
        {next ? (
          <Button
            className="flex-1 px-2 py-2.5"
            data-e2e="knowledge:viewer-next-lesson-cta"
            onClick={() => onGo(next)}
          >
            Następna lekcja
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      {next ? null : (
        <p className="text-sm font-medium">To była ostatnia lekcja.</p>
      )}
      <Button variant="ghost" className="w-auto px-4 py-2" onClick={onRepeat}>
        <RotateCcw className="size-4" aria-hidden="true" />
        Powtórz lekcję
      </Button>
      <div className="mt-3 flex w-full flex-col gap-5 text-left">
        {lessonsAround(lessons, lessonId).map((catalog) => (
          <section
            key={catalog.id}
            aria-label={`Katalog: ${catalog.name}`}
            className="flex flex-col gap-2"
          >
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <FolderTree
                className="size-5 shrink-0 text-brand"
                aria-hidden="true"
              />
              {catalog.name}
            </h3>
            <ul className="flex flex-col gap-2">
              {catalog.lessons.map((lesson) => (
                <Row
                  key={lesson.id}
                  lesson={lesson}
                  mark={markOf(lesson.id)}
                  tracked={seen !== null}
                  onGo={onGo}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};
