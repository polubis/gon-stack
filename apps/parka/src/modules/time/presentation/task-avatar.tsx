import { cn } from '@repo/react-kit/cn';
import { CategoryIcon, type CategoryIconId } from '@/shared/ui/icon';

type Category = { name: string; icon: CategoryIconId; color: string };

type Props = {
  category: Category;
  /** 0-1 share of the workflow reached; `null` for a task with no status (backlog). */
  progress: number | null;
  /** Priority 1-10: that many of the ten ring segments are lit. */
  priority: number | null;
  className?: string;
};

const SEGMENTS = Array.from({ length: 10 }, (_, i) => i);
const RADIUS = 20;

/** Ring of ten segments around the icon; `lit` of them carry the category color. */
const PriorityRing = ({ lit, color }: { lit: number; color: string }) => (
  <svg
    viewBox="0 0 44 44"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
    fill="none"
    stroke={color}
    strokeWidth="2.5"
  >
    {SEGMENTS.map((i) => (
      <circle
        key={i}
        cx="22"
        cy="22"
        r={RADIUS}
        pathLength="10"
        strokeDasharray="0.75 9.25"
        strokeDashoffset={-i}
        data-lit={i < lit}
        className="opacity-20 data-[lit=true]:opacity-100"
      />
    ))}
  </svg>
);

/**
 * Category icon of a task row. The tint behind it fills like a pie with the
 * progress through the workflow, the ring around it shows the priority.
 */
export const TaskAvatar = ({
  category,
  progress,
  priority,
  className,
}: Props) => {
  const fill = progress === null ? 0 : Math.round(progress * 100);
  return (
    <span
      className={cn(
        'relative grid h-11 w-11 shrink-0 place-items-center',
        className,
      )}
      data-progress={progress === null ? undefined : fill}
    >
      {priority !== null ? (
        <PriorityRing
          lit={Math.min(Math.max(Math.round(priority), 0), 10)}
          color={category.color}
        />
      ) : null}
      <span
        className="grid h-9 w-9 place-items-center rounded-full transition-[background] duration-300 motion-reduce:transition-none"
        style={{
          color: category.color,
          background:
            progress === null
              ? `${category.color}1a`
              : `conic-gradient(${category.color}59 ${fill}%, ${category.color}1a 0)`,
        }}
      >
        <CategoryIcon id={category.icon} className="h-4.5 w-4.5" />
      </span>
    </span>
  );
};
