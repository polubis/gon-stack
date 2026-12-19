import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import type { Status, Task } from '../domain/models';
import { stepName, stepOf, workflow, type Step } from '../domain/status';
import { moveFocus } from './add-menu';

/** How long a press must last to jump to the last step. */
export const HOLD_MS = 1500;

const ITEM =
  'relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand select-none touch-manipulation';

type Props = {
  task: Task;
  statuses: Status[];
  onPick: (step: Step) => void;
  onBack: () => void;
};

/** Press on an option: a short one picks it, a hold of `HOLD_MS` sends the task to the last step. */
const useHold = (onHold: () => void) => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  useEffect(() => stop, []);
  return {
    holding,
    wasHeld: () => {
      const result = held.current;
      held.current = false;
      return result;
    },
    bind: {
      onPointerDown: (event: { button: number }) => {
        if (event.button !== 0) return;
        held.current = false;
        setHolding(true);
        timer.current = setTimeout(() => {
          held.current = true;
          stop();
          onHold();
        }, HOLD_MS);
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onContextMenu: (event: { preventDefault: () => void }) =>
        event.preventDefault(),
    },
  };
};

const Option = ({
  step,
  label,
  current,
  last,
  onPick,
}: {
  step: Step;
  label: string;
  current: boolean;
  last: Step;
  onPick: (step: Step) => void;
}) => {
  const hold = useHold(() => onPick(last));
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={current}
      data-e2e={`time:task-step-option:${step}`}
      {...hold.bind}
      onClick={() => {
        if (hold.wasHeld()) return;
        onPick(step);
      }}
      className={ITEM}
    >
      <span
        aria-hidden="true"
        data-holding={hold.holding}
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 w-0 bg-brand/15 transition-[width] duration-0 motion-reduce:hidden',
          'data-[holding=true]:w-full data-[holding=true]:duration-1500 data-[holding=true]:ease-linear',
        )}
      />
      <span className="relative flex-1">{label}</span>
      {current ? (
        <Check className="relative h-4 w-4 text-brand" aria-hidden="true" />
      ) : null}
    </button>
  );
};

/** Status popup content: every step of the workflow; hold any of them to finish the task. */
export const TaskStatusOptions = ({
  task,
  statuses,
  onPick,
  onBack,
}: Props) => {
  const steps = workflow(statuses);
  const last = steps[steps.length - 1]!;
  const current = stepOf(task);
  const menu = useRef<HTMLDivElement>(null);
  // The list replaces the menu: keep the keyboard on the current step.
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, []);
  return (
    <div
      ref={menu}
      role="menu"
      aria-label={`Zmień status: ${task.title}`}
      onKeyDown={moveFocus}
      className="flex flex-col gap-1"
    >
      <button
        type="button"
        role="menuitem"
        aria-label="Wróć do menu"
        onClick={onBack}
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Przytrzymaj, aby zakończyć
      </button>
      {steps.map((step) => (
        <Option
          key={step}
          step={step}
          label={stepName(step, statuses)}
          current={step === current}
          last={last}
          onPick={onPick}
        />
      ))}
    </div>
  );
};
