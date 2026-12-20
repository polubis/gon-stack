import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import type { Status, Task } from '../domain/models';
import { stepName, stepOf, workflow, type Step } from '../domain/status';
import { moveFocus } from './add-menu';

/** How long a press on "Zmień status" must last to jump to the last step. */
export const HOLD_MS = 1500;

const ITEM =
  'relative flex w-full items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand select-none touch-manipulation';

type Props = {
  task: Task;
  statuses: Status[];
  onPick: (step: Step) => void;
  onBack: () => void;
};

/** Press (pointer or Enter/Space) on a control: a short one calls `onPress`, a hold of `HOLD_MS` calls `onHold` instead. */
export const useHold = (onPress: () => void, onHold: () => void) => {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (timer.current) return;
    held.current = false;
    setHolding(true);
    timer.current = setTimeout(() => {
      held.current = true;
      stop();
      onHold();
    }, HOLD_MS);
  };
  const release = () => {
    const pending = timer.current !== null;
    stop();
    return pending;
  };
  useEffect(() => stop, []);
  return {
    holding,
    bind: {
      onPointerDown: (event: { button: number }) => {
        if (event.button === 0) start();
      },
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onContextMenu: (event: { preventDefault: () => void }) =>
        event.preventDefault(),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        start();
      },
      onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (release()) onPress();
      },
      onClick: (event: { detail: number }) => {
        // Keyboard activation (detail 0) is handled on key up.
        if (event.detail === 0) return;
        if (held.current) {
          held.current = false;
          return;
        }
        onPress();
      },
    },
  };
};

const Option = ({
  step,
  label,
  current,
  onPick,
}: {
  step: Step;
  label: string;
  current: boolean;
  onPick: (step: Step) => void;
}) => (
  <button
    type="button"
    role="menuitemradio"
    aria-checked={current}
    data-e2e={`time:task-step-option:${step}`}
    onClick={() => onPick(step)}
    className={ITEM}
  >
    <span className="flex-1">{label}</span>
    {current ? (
      <Check className="h-4 w-4 text-brand" aria-hidden="true" />
    ) : null}
  </button>
);

/** Status popup content: every step of the workflow. */
export const TaskStatusOptions = ({
  task,
  statuses,
  onPick,
  onBack,
}: Props) => {
  const steps = workflow(statuses);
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
        Wróć
      </button>
      {steps.map((step) => (
        <Option
          key={step}
          step={step}
          label={stepName(step, statuses)}
          current={step === current}
          onPick={onPick}
        />
      ))}
    </div>
  );
};
