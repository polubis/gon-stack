import {
  ChevronLeft,
  ChevronRight,
  CheckCheck,
  CircleCheck,
  Film,
  Flag,
  FolderTree,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { countLabel, plural } from '@/shared/i18n/plural';
import { Button } from '@/shared/ui/controls';
import { Ring } from '@/shared/ui/ring';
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
        {tracked && doneCount > 0
          ? // After "z" the noun is in the genitive: "1 z 1 rolki", "1 z 3 rolek".
            `${doneCount} z ${reelCount} ${reelCount === 1 ? 'rolki' : 'rolek'}`
          : countLabel(reelCount, ['rolka', 'rolki', 'rolek'])}
      </span>
    </>
  );
  const card =
    'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left';
  return (
    <li>
      {mark === 'current' ? (
        <div
          aria-current="step"
          className={cn(card, 'border-2 border-brand bg-brand-softer')}
        >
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

/** How the lesson went: one block with the verdict and, when kept, the progress. */
const Summary = ({
  total,
  seen,
  last,
}: {
  total: number;
  seen: number | null;
  /** No lesson follows this one. */
  last: boolean;
}) => {
  const done = seen !== null && seen >= total;
  const left = seen === null ? 0 : total - seen;
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center gap-3 rounded-2xl border px-4 py-5',
        done ? 'border-brand bg-brand-softer' : 'border-line bg-card',
      )}
    >
      {seen === null ? (
        <span className="grid size-28 place-items-center rounded-full bg-hover">
          <Film className="size-10 text-ink-soft" aria-hidden="true" />
        </span>
      ) : (
        <Ring
          pct={(seen / total) * 100}
          label={`Przeczytane: ${seen} z ${total}`}
          className="size-28"
        >
          <span className="flex flex-col items-center">
            {done ? (
              <CircleCheck className="size-7 text-brand" aria-hidden="true" />
            ) : null}
            {seen} z {total}
          </span>
        </Ring>
      )}
      <h2 className="text-xl font-semibold">
        {done ? 'Lekcja ukończona' : 'Koniec rolek'}
      </h2>
      <p className="text-sm text-ink-soft">
        {seen === null
          ? `Ta lekcja ma ${countLabel(total, ['rolkę', 'rolki', 'rolek'])}.`
          : done
            ? 'Cała lekcja za Tobą.'
            : `${plural(left, ['Została', 'Zostały', 'Zostało'])} ${countLabel(left, ['rolka', 'rolki', 'rolek'])} do przeczytania.`}
      </p>
      {last ? (
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Flag className="size-4 shrink-0 text-brand" aria-hidden="true" />
          To była ostatnia lekcja w planie.
        </p>
      ) : null}
    </div>
  );
};

/**
 * Screen after the last reel: on to the previous or next lesson, and the
 * lessons around this one, grouped by catalog like a shared link shows them.
 */
export const LessonEnd = ({
  lessons,
  lessonId,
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
  const unread = onCompleteAll !== undefined;
  // One primary action: mark all while something is unread, otherwise move on.
  // Secondaries share a row while unread, so marking all does not move the list.
  const secondary = [
    prev ? (
      <Button
        key="prev"
        variant="ghost"
        className="px-2 py-2.5"
        data-e2e="knowledge:viewer-prev-lesson-cta"
        onClick={() => onGo(prev)}
      >
        <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
        Poprzednia lekcja
      </Button>
    ) : null,
    unread && next ? (
      <Button
        key="next"
        variant="ghost"
        className="px-2 py-2.5"
        data-e2e="knowledge:viewer-next-lesson-cta"
        onClick={() => onGo(next)}
      >
        Następna lekcja
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
      </Button>
    ) : null,
    <Button
      key="repeat"
      variant="ghost"
      className="px-2 py-2.5"
      onClick={onRepeat}
    >
      <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
      Powtórz lekcję
    </Button>,
  ].filter((button) => button !== null);
  return (
    <div className="my-auto flex w-full animate-rise flex-col items-center gap-3 text-center motion-reduce:animate-none">
      <Summary total={total} seen={seen} last={next === null} />
      {onCompleteAll ? (
        <Button
          key="complete-all"
          className="py-2.5"
          data-e2e="knowledge:viewer-complete-all"
          onClick={onCompleteAll}
        >
          <CheckCheck className="size-4 shrink-0" aria-hidden="true" />
          Oznacz wszystkie jako przeczytane
        </Button>
      ) : next ? (
        <Button
          key="next-primary"
          className="py-2.5"
          data-e2e="knowledge:viewer-next-lesson-cta"
          onClick={() => onGo(next)}
        >
          Następna lekcja
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        </Button>
      ) : null}
      <div
        className={cn(
          'grid w-full gap-2',
          unread &&
            'grid-cols-2 [&>:only-child]:col-span-2 [&>:nth-child(3)]:col-span-2 max-[30rem]:*:gap-1 max-[30rem]:*:px-1 max-[30rem]:*:py-3 max-[30rem]:*:text-xs',
        )}
      >
        {secondary}
      </div>
      <div className="mt-3 flex w-full flex-col gap-5 border-t border-line pt-5 text-left">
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
