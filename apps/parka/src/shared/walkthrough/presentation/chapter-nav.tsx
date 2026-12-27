import { cn } from '@repo/react-kit/cn';
import { useContext } from './context';

/** One chip per group, in step order: jumps to the group's first step. */
export const ChapterNav = () => {
  const ctx = useContext();
  const steps = ctx.useSteps();
  const active = ctx.useActiveStep();
  const groups = [
    ...new Set(steps.flatMap(({ group }) => (group ? [group] : []))),
  ];

  if (groups.length < 2) {
    return null;
  }

  return (
    <nav aria-label="Rozdziały przewodnika" className="-mx-1 mb-4">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(0,1fr))] gap-1 px-1 py-1 text-caption">
        {groups.map((group) => {
          const isActive = active?.group === group;
          return (
            <li key={group} className="min-w-0">
              <button
                type="button"
                data-e2e={`walkthrough:chapter:${group}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() =>
                  ctx.goTo(steps.findIndex((step) => step.group === group))
                }
                className={cn(
                  'pressable min-h-8 w-full truncate rounded-full px-1 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  isActive
                    ? 'bg-brand text-on-brand'
                    : 'bg-brand-soft text-ink hover:bg-hover',
                )}
              >
                {group}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
