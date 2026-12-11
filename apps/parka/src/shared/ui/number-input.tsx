import { useRef, useState, type ComponentProps } from 'react';
import { CalculatorButton } from '@/shared/calculator/calculator-button';
import { cn } from '@repo/react-kit/cn';
import { Input, useField } from './controls';

const parse = (text: string): number => {
  const n = Number(text.replace(',', '.'));
  return Number.isNaN(n) ? 0 : n;
};

const format = (value: number): string => (value === 0 ? '' : String(value));

/**
 * Text-based numeric field: accepts `,` or `.` as decimal separator, keeps
 * partial input (`3,`) and can be fully cleared. Reports `0` when empty.
 * Editable fields get a calculator button inside, right side.
 */
export const NumberInput = ({
  value,
  onValueChange,
  integer = false,
  className,
  ...props
}: Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'inputMode'
> & {
  value: number;
  onValueChange: (value: number) => void;
  integer?: boolean;
}) => {
  const [text, setText] = useState(format(value));
  const shown = parse(text) === value ? text : format(value);

  const ref = useRef<HTMLInputElement>(null);
  const field = useField();
  const calculable = !props.disabled && !props.readOnly;
  const label =
    props['aria-label'] ?? field?.label ?? props.placeholder ?? 'pole';

  return (
    <div className="relative">
      <Input
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        placeholder="0"
        {...props}
        ref={ref}
        className={cn(calculable && 'pr-10', className)}
        value={shown}
        onChange={(e) => {
          const next = e.target.value;
          if (!(integer ? /^\d*$/ : /^\d*[.,]?\d*$/).test(next)) return;
          setText(next);
          onValueChange(parse(next));
        }}
      />
      {calculable ? (
        <CalculatorButton
          target={ref}
          label={label}
          integer={integer}
          className="absolute right-2 top-1/2 -translate-y-1/2"
        />
      ) : null}
    </div>
  );
};
