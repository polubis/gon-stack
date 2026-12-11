import { useEffect, useRef, useState } from 'react';
import { Calculator, Check, Delete } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { OverlayDialog } from '@/shared/ui/overlay-dialog';
import { evaluate, formatResult } from './evaluate';

const KEYS = [
  ['C', '(', ')', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', ',', '⌫', '='],
] as const;

const KEY_CLASS =
  'grid h-11 place-items-center rounded-2xl text-base font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/**
 * Calculator popup: an editable expression (typing and keypad both feed it),
 * a live result and a "Wstaw" button. Nothing is written anywhere until
 * `onAccept` gets the formatted result; Esc cancels.
 */
export const CalculatorOverlay = ({
  label,
  initial,
  integer,
  onAccept,
  onCancel,
}: {
  label: string;
  initial: string;
  integer: boolean;
  onAccept: (text: string) => void;
  onCancel: () => void;
}) => {
  const [expression, setExpression] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const result = evaluate(expression);
  const negative = result !== null && result < 0;
  const insertable = result !== null && !negative;

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  const press = (key: (typeof KEYS)[number][number]) => {
    if (key === 'C') setExpression('');
    else if (key === '⌫') setExpression((e) => e.slice(0, -1));
    else if (key === '=') {
      if (result !== null) setExpression(formatResult(result, false));
    } else setExpression((e) => e + key);
    input.current?.focus();
  };

  const insert = () => {
    if (result !== null && insertable) onAccept(formatResult(result, integer));
  };

  return (
    <OverlayDialog label={`Kalkulator: ${label}`} onCancel={onCancel}>
      <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-ink">
        <Calculator className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="flex w-full flex-col gap-1">
        <input
          ref={input}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          aria-label="Działanie"
          data-e2e="calculator:expression"
          placeholder="np. 12,5 × 3 + 4"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            if (insertable && expression.trim() === formatResult(result, false))
              insert();
            else if (result !== null)
              setExpression(formatResult(result, false));
          }}
          className="w-full rounded-2xl bg-hover px-4 py-3 text-right text-lg text-ink placeholder:text-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
        <output
          role="status"
          data-e2e="calculator:result"
          aria-label="Wynik"
          className={cn(
            'min-h-6 px-2 text-right text-sm',
            negative || (result === null && expression.trim() !== '')
              ? 'text-danger'
              : 'text-ink-soft',
          )}
        >
          {result !== null
            ? `= ${formatResult(result, false).replace('.', ',')}${negative ? ' (wynik ujemny)' : ''}`
            : expression.trim() === ''
              ? 'Wpisz działanie'
              : 'Niepełne działanie'}
        </output>
      </div>
      <div className="grid w-full grid-cols-4 gap-2">
        {KEYS.flat().map((key) => (
          <button
            key={key}
            type="button"
            data-e2e={`calculator:key:${key}`}
            aria-label={
              key === '⌫' ? 'Usuń znak' : key === 'C' ? 'Skasuj wszystko' : key
            }
            onClick={() => press(key)}
            className={cn(
              KEY_CLASS,
              'hover:opacity-90',
              key === '=' ? 'bg-brand text-card' : 'bg-hover text-ink',
            )}
          >
            {key === '⌫' ? (
              <Delete className="h-4 w-4" aria-hidden="true" />
            ) : (
              key
            )}
          </button>
        ))}
      </div>
      <div className="flex w-full gap-2">
        <button
          type="button"
          data-e2e="calculator:cancel"
          onClick={onCancel}
          className="flex-1 rounded-full bg-hover px-5 py-2 text-sm font-medium text-ink hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Anuluj
        </button>
        <button
          type="button"
          data-e2e="calculator:insert"
          disabled={!insertable}
          onClick={insert}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-medium text-card hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-40"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Wstaw
        </button>
      </div>
    </OverlayDialog>
  );
};
