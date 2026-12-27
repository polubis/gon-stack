import { ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useContext } from './context';
import { useReducedMotion } from './use-reduced-motion';

const ICON_BUTTON =
  'grid size-9 place-items-center rounded-full border border-line-strong bg-card text-ink hover:bg-brand-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/**
 * Pause and replay of the moving scene (hidden when motion is reduced: the
 * scene is still then), plus "Spróbuj" that opens the feature.
 * One fixed-height row on every step: nothing jumps.
 */
export const SceneControls = () => {
  const ctx = useContext();
  const step = ctx.useActiveStep();
  const isPaused = ctx.useIsPaused();
  const isStill = useReducedMotion();

  if (!step) {
    return null;
  }

  return (
    <div className="mt-3 flex min-h-9 w-full items-center gap-2">
      {isStill ? null : (
        <>
          <button
            type="button"
            data-e2e="walkthrough:pause"
            aria-label={isPaused ? 'Wznów animację' : 'Wstrzymaj animację'}
            onClick={ctx.togglePause}
            className={ICON_BUTTON}
          >
            {isPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-e2e="walkthrough:replay"
            aria-label="Odtwórz ponownie"
            onClick={ctx.replay}
            className={ICON_BUTTON}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      )}
      {step.tryHref ? (
        <button
          type="button"
          data-e2e="walkthrough:try"
          aria-label={`Spróbuj: ${step.title}`}
          onClick={ctx.tryStep}
          className="pressable ml-auto inline-flex min-h-9 items-center gap-1 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Spróbuj
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
};
