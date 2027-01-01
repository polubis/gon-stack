import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { signedMoney, signedPercent } from '../domain/labels';

/** Gain or loss on a plain card: arrow + sign + colour. */
export const Gain = ({
  amount,
  pct,
  compact = false,
  className,
}: {
  amount: number;
  pct?: number;
  /** Only the percent (tight rows). */
  compact?: boolean;
  className?: string;
}) => {
  const flat = Math.round(amount) === 0;
  const Icon = amount >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 tabular-nums',
        flat ? 'text-ink-soft' : amount > 0 ? 'text-gain' : 'text-danger',
        className,
      )}
    >
      {flat ? null : (
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {compact && pct !== undefined
        ? signedPercent(pct)
        : `${signedMoney(amount)}${pct === undefined ? '' : ` (${signedPercent(pct)})`}`}
    </span>
  );
};
