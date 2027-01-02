import type { ComponentProps, CSSProperties } from 'react';
import { cn } from '@repo/react-kit/cn';
import { useTextOverflow } from './use-text-overflow';
import { useTypedText } from './use-typed-text';

/** Reading pace of a panning text; it rests for the remaining share of a pass. */
const PAN_PX_PER_SECOND = 12;
const PAN_MOVING_SHARE = 0.64;
const PAN_MIN_SECONDS = 10;

const panStyle = (overflow: number): CSSProperties =>
  ({
    '--pan': `-${overflow}px`,
    animationDuration: `${Math.max(PAN_MIN_SECONDS, overflow / PAN_PX_PER_SECOND / PAN_MOVING_SHARE)}s`,
  }) as CSSProperties;

type Props = Omit<ComponentProps<'span'>, 'children'> & {
  text: string;
  textClassName?: string;
};

/**
 * One line always. A new text is typed in; a too long one pans. Reduced motion:
 * nothing moves, `className` decides how the rest is reached.
 */
export const PanText = ({
  text,
  className,
  textClassName,
  ...props
}: Props) => {
  const shown = useTypedText(text);
  const { boxRef, textRef, overflow } = useTextOverflow();
  // The text stands still while it swaps; a new one pans from its start.
  const pans = overflow > 0 && shown === text;
  return (
    <span
      {...props}
      ref={boxRef}
      className={cn('min-w-0 overflow-hidden whitespace-nowrap', className)}
    >
      <span
        ref={textRef}
        className={cn(
          'inline-block motion-reduce:inline',
          pans && ['animate-pan motion-reduce:animate-none', textClassName],
        )}
        style={pans ? panStyle(overflow) : undefined}
      >
        {shown}
      </span>
    </span>
  );
};
