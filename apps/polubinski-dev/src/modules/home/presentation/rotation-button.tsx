import { Pause, Play } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';

type RotationButtonProps = {
  paused: boolean;
  subject: string;
  onToggle: () => void;
  className?: string;
};

// Content which moves by itself needs a pause (WCAG 2.2.2). Asking for reduced
// motion stops the movement, so then there is nothing to control.
const RotationButton = ({
  paused,
  subject,
  onToggle,
  className,
}: RotationButtonProps) => {
  const Icon = paused ? Play : Pause;

  return (
    <button
      type="button"
      className={cn(
        'mt-6 flex cursor-pointer items-center gap-2 rounded-full border border-primary-500/20 bg-primary-500/5 px-4 py-2 text-small font-500 transition-colors hover:text-primary-500 motion-reduce:hidden',
        className,
      )}
      onClick={onToggle}
    >
      <Icon className="size-4 text-primary-500" aria-hidden="true" />
      {paused ? 'Wznów' : 'Zatrzymaj'} {subject}
    </button>
  );
};

export { RotationButton };
