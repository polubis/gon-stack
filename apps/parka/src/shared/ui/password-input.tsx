import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ClearableInput } from './clearable';

/** Password field with a show/hide toggle; never offers dictation. */
export const PasswordInput = (
  props: Omit<ComponentProps<typeof ClearableInput>, 'type' | 'dictation'>,
) => {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;

  return (
    <ClearableInput
      {...props}
      type={shown ? 'text' : 'password'}
      dictation={false}
      trailing={
        <button
          type="button"
          aria-pressed={shown}
          aria-label={shown ? 'Ukryj hasło' : 'Pokaż hasło'}
          onClick={() => setShown((v) => !v)}
          className="grid h-6 w-6 place-items-center rounded-full text-ink-soft hover:bg-brand-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    />
  );
};
