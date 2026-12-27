import { atom, computed } from '@repo/react-kit/supa-store';
import type { WalkthroughOutcome, WalkthroughStep } from '../domain/models';

export const createStore = () => {
  const $steps = atom<WalkthroughStep[]>([]);
  const $activeStepIndex = atom(0);
  const $outcome = atom<WalkthroughOutcome | null>(null);
  /** The active step's scene is frozen where it is. */
  const $isPaused = atom(false);
  /** Bumped to play the active step's scene from the start again. */
  const $replays = atom(0);
  /** Where "Spróbuj" asked to go once the walkthrough ends. */
  const $exitHref = atom<string | null>(null);

  return {
    $steps,
    $activeStepIndex,
    $outcome,
    $isPaused,
    $replays,
    $exitHref,
    $totalSteps: computed([$steps], (steps) => steps.length),
    $activeStep: computed(
      [$activeStepIndex, $steps],
      (activeStepIndex, steps) => steps[activeStepIndex],
    ),
    $hasPreviousStep: computed(
      [$activeStepIndex],
      (activeStepIndex) => activeStepIndex > 0,
    ),
    $isLastStep: computed(
      [$activeStepIndex, $steps],
      (activeStepIndex, steps) => activeStepIndex >= steps.length - 1,
    ),
    $progressPercentage: computed(
      [$activeStepIndex, $steps],
      (activeStepIndex, steps) =>
        steps.length === 0 ? 0 : ((activeStepIndex + 1) / steps.length) * 100,
    ),
    $isFinished: computed([$outcome], (outcome) => outcome !== null),
  };
};

export type Store = ReturnType<typeof createStore>;

/** A new step plays its scene from the start. */
export const showStep = (store: Store, index: number): void => {
  const last = store.$steps.get().length - 1;
  store.$activeStepIndex.set(Math.max(0, Math.min(last, index)));
  store.$isPaused.set(false);
};
