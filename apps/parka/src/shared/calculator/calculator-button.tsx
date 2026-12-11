import type { RefObject } from 'react';
import { Calculator } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { closeModal, openModal } from '@/shared/router/modal-stack';
import { setNativeValue } from '@/shared/ui/native-value';
import { useOverlayModal } from '@/shared/ui/overlay-dialog';
import { CalculatorOverlay } from './calculator-overlay';

/**
 * Calculator icon that opens a calculator popup seeded with the field's value.
 * The confirmed result is written into `target` once, via the normal change
 * event. The popup is a URL modal (`calculator:<label>`): native Back closes
 * only it, never the modal under it.
 */
export const CalculatorButton = ({
  target,
  label,
  integer = false,
  className,
}: {
  target: RefObject<HTMLInputElement | null>;
  /** Accessible name of the field the result goes into. */
  label: string;
  /** Whole numbers only: the result is rounded. */
  integer?: boolean;
  className?: string;
}) => {
  const modal = `calculator:${label}`;
  const open = useOverlayModal(
    modal,
    () => closeModal(modal),
    () => target.current?.focus(),
  );

  return (
    <>
      <button
        type="button"
        aria-label={`Kalkulator: ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-e2e={`calculator:open:${label}`}
        disabled={open}
        onClick={() => openModal(modal)}
        className={cn(
          'grid h-6 w-6 place-items-center rounded-full text-ink-soft hover:bg-brand-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          className,
        )}
      >
        <Calculator className="h-4 w-4" aria-hidden="true" />
      </button>
      {open ? (
        <CalculatorOverlay
          label={label}
          initial={target.current?.value ?? ''}
          integer={integer}
          onAccept={(text) => {
            if (target.current) setNativeValue(target.current, text);
            closeModal(modal);
          }}
          onCancel={() => closeModal(modal)}
        />
      ) : null}
    </>
  );
};
