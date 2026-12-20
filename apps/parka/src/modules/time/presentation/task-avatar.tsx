import { cn } from '@repo/react-kit/cn';
import { CategoryIcon, type CategoryIconId } from '@/shared/ui/icon';

type Category = { name: string; icon: CategoryIconId; color: string };

type Props = {
  category: Category;
  /** 0-1 share of the workflow reached; `null` for a task with no status (backlog). */
  progress: number | null;
  /** Priority 1-10: that many of the ten dashes of the border are lit. */
  priority: number | null;
  className?: string;
};

const DASHES = Array.from({ length: 10 }, (_, i) => i);
const RADIUS = 19;

/** Dashed border drawn inside the circle box: it never makes the avatar bigger. `lit` dashes carry the category color. */
const PriorityBorder = ({ lit, color }: { lit: number; color: string }) => (
  <svg
    viewBox="0 0 40 40"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
    fill="none"
    stroke={color}
    strokeWidth="2"
  >
    {DASHES.map((i) => (
      <circle
        key={i}
        cx="20"
        cy="20"
        r={RADIUS}
        pathLength="10"
        strokeDasharray="0.7 9.3"
        strokeDashoffset={-i}
        data-lit={i < lit}
        className="opacity-25 data-[lit=true]:opacity-100"
      />
    ))}
  </svg>
);

/**
 * Category icon of a task row, one box of the same size with or without cues.
 * Inside the circle the progress fills from the left in the category color on a
 * lighter tint of it; the dashed border around shows the priority.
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
        'relative grid h-10 w-10 shrink-0 place-items-center',
        className,
      )}
      data-progress={progress === null ? undefined : fill}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute rounded-full',
          priority === null ? 'inset-0' : 'inset-1',
        )}
        style={{
          background:
            progress === null
              ? `${category.color}26`
              : `linear-gradient(to right, ${category.color} ${fill}%, ${category.color}26 ${fill}%)`,
        }}
      />
      {priority !== null ? (
        <PriorityBorder
          lit={Math.min(Math.max(Math.round(priority), 0), 10)}
          color={category.color}
        />
      ) : null}
      <span
        className={cn('relative', progress !== null && 'text-white')}
        style={{
          color: progress === null ? category.color : undefined,
          filter: `drop-shadow(0 0 0.0625rem ${category.color})`,
        }}
      >
        <CategoryIcon id={category.icon} className="h-4.5 w-4.5" />
      </span>
    </span>
  );
};
