import { useContext } from './context';
import { ChapterNav } from './chapter-nav';
import { StepView } from './step-view';
import { SceneControls } from './scene-controls';
import { ProgressDots } from './progress-dots';
import { PrimaryAction } from './primary-action';
import { PrevAction } from './prev-action';
import { SkipAction } from './skip-action';

type RouterProps = {
  skipLabel?: string;
  autoFocusPrimary?: boolean;
};

export const Router = ({ skipLabel, autoFocusPrimary }: RouterProps) => {
  const ctx = useContext();
  const isFinished = ctx.useIsFinished();
  const hasPrevious = ctx.useHasPreviousStep();

  if (isFinished) {
    return null;
  }

  // Two equal slots on every step: secondary left, primary right.
  return (
    <>
      <ChapterNav />
      <div className="flex flex-1 flex-col items-center text-center">
        <StepView />
        <SceneControls />
        <ProgressDots />
      </div>
      <div className="mt-5 grid w-full grid-cols-2 gap-3">
        {hasPrevious ? <PrevAction /> : <SkipAction label={skipLabel} />}
        <PrimaryAction autoFocus={autoFocusPrimary} />
      </div>
    </>
  );
};
