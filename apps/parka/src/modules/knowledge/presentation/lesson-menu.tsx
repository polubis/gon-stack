import type { ComponentProps, ReactNode } from 'react';
import { CheckCheck, Ellipsis } from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { cn } from '@repo/react-kit/cn';
import { ITEM, moveFocus } from './add-menu';

/** The ids of the two places that list lessons. */
type TriggerE2eId =
  `knowledge:topic-more:${string}` | `share-preview:more:${string}`;
type CompleteE2eId =
  `knowledge:topic-complete:${string}` | `share-preview:complete:${string}`;

/**
 * "More" popover of a lesson row, the same in the app and in a shared link;
 * the items differ, so each list brings its own.
 */
export const LessonMenu = ({
  title,
  open,
  onOpenChange,
  onCloseAutoFocus,
  children,
  'data-e2e': e2e,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where focus goes when the trigger does not outlive the menu. */
  onCloseAutoFocus?: ComponentProps<typeof Popover.Content>['onCloseAutoFocus'];
  children: ReactNode;
  'data-e2e': TriggerE2eId;
}) => {
  const label = `Więcej: ${title}`;
  return (
    <Popover.Root modal open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        aria-haspopup="menu"
        aria-label={label}
        data-e2e={e2e}
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          open && 'bg-hover',
        )}
      >
        <Ellipsis className="size-5" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={16}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)
              .querySelector<HTMLElement>('[role="menuitem"]')
              ?.focus();
          }}
          onCloseAutoFocus={onCloseAutoFocus}
          className="z-(--z-popover) w-64 animate-pop-in rounded-2xl border border-line bg-card p-2 shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div
            role="menu"
            aria-label={label}
            onKeyDown={moveFocus}
            className="flex flex-col gap-1"
          >
            {children}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

/** Marks every unread reel of the lesson; render only while there is one. */
export const CompleteLessonItem = ({
  title,
  onClick,
  'data-e2e': e2e,
}: {
  title: string;
  onClick: () => void;
  'data-e2e': CompleteE2eId;
}) => (
  <button
    type="button"
    role="menuitem"
    aria-label={`Oznacz jako przeczytane wszystkie rolki lekcji: ${title}`}
    data-e2e={e2e}
    onClick={onClick}
    className={ITEM}
  >
    <CheckCheck className="size-4 text-ink-soft" aria-hidden="true" />
    Oznacz jako przeczytane
  </button>
);
