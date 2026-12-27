import { cn } from '@repo/react-kit/cn';
import { useContext } from './context';

/**
 * Where the walkthrough is. With groups only the active group's steps show
 * (fits a phone); each dot jumps to its step.
 */
export const ProgressDots = () => {
  const ctx = useContext();
  const steps = ctx.useSteps();
  const total = ctx.useTotalSteps();
  const active = ctx.useActiveStepIndex();
  const group = steps[active]?.group;
  const shown = steps
    .map((step, index) => ({ step, index }))
    .filter(({ step }) => step.group === group);

  return (
    <ol
      className="mt-3 flex min-h-6 flex-wrap justify-center gap-0.5"
      aria-label={`Krok ${active + 1} z ${total}`}
    >
      {shown.map(({ step, index }) => (
        <li key={step.id}>
          <button
            type="button"
            data-e2e={`walkthrough:dot:${index + 1}`}
            aria-label={step.title}
            aria-current={index === active ? 'step' : undefined}
            onClick={() => ctx.goTo(index)}
            className="group grid size-6 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span
              className={cn(
                'block h-1.5 rounded-full transition-all motion-reduce:transition-none',
                index === active
                  ? 'w-5 bg-brand'
                  : 'w-1.5 bg-track-strong group-hover:bg-ink-soft',
              )}
            />
          </button>
        </li>
      ))}
    </ol>
  );
};
