import type { WalkthroughStep } from '../domain/models';
import type { Registry } from './registry';
import type { Store } from './store';

export const createFacade = (store: Store, trigger: Registry['trigger']) => {
  return {
    init: (steps: WalkthroughStep[]) => trigger('[TRIGGER]_INIT', { steps }),
    next: () => trigger('[TRIGGER]_NEXT'),
    prev: () => trigger('[TRIGGER]_PREV'),
    goTo: (index: number) => trigger('[TRIGGER]_GO_TO', { index }),
    togglePause: () => trigger('[TRIGGER]_TOGGLE_PAUSE'),
    replay: () => trigger('[TRIGGER]_REPLAY'),
    tryStep: () => trigger('[TRIGGER]_TRY'),
    skip: () => trigger('[TRIGGER]_SKIP'),
    useOutcome: () => store.$outcome.use(),
    useExitHref: () => store.$exitHref.use(),
    useIsFinished: () => store.$isFinished.use(),
    useSteps: () => store.$steps.use(),
    useActiveStepIndex: () => store.$activeStepIndex.use(),
    useActiveStep: () => store.$activeStep.use(),
    useTotalSteps: () => store.$totalSteps.use(),
    useProgressPercentage: () => store.$progressPercentage.use(),
    useHasPreviousStep: () => store.$hasPreviousStep.use(),
    useIsLastStep: () => store.$isLastStep.use(),
    useIsPaused: () => store.$isPaused.use(),
    useReplays: () => store.$replays.use(),
  };
};

export type Facade = ReturnType<typeof createFacade>;
