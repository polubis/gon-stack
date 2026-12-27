import { cn } from '@repo/react-kit/cn';
import { useContext } from './context';

export const StepView = () => {
  const ctx = useContext();
  const step = ctx.useActiveStep();
  const isPaused = ctx.useIsPaused();
  const replays = ctx.useReplays();

  if (!step) {
    return null;
  }

  const Illustration = step.illustration;

  // Keyed by step: each step enters as a whole, the frame never resizes.
  return (
    <div aria-live="polite" className="w-full">
      <div
        key={step.id}
        className="flex w-full animate-view-enter flex-col items-center motion-reduce:animate-none"
      >
        {/* Replay remounts the scene, so it plays from its first beat. */}
        <div
          key={replays}
          aria-hidden="true"
          data-e2e="walkthrough:scene"
          data-paused={isPaused ? 'true' : undefined}
          className={cn(
            'w-full',
            isPaused && '[&_*]:[animation-play-state:paused]',
          )}
        >
          <Illustration />
        </div>
        {/* Two-line slots: a short step never shrinks the frame (no jump). */}
        <h2
          data-e2e="walkthrough:title"
          className="mt-5 flex min-h-[2lh] items-center justify-center text-xl font-semibold tracking-tight md:text-2xl"
        >
          {step.title}
        </h2>
        <p className="mt-1 min-h-[3lh] max-w-sm text-sm text-ink-soft md:text-base">
          {step.body}
        </p>
      </div>
    </div>
  );
};
