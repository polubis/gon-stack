import { type ComponentProps, type KeyboardEvent } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  FileText,
  Flag,
  Inbox,
  ListChecks,
  Repeat,
  Settings2,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { useSequencedOpen } from '@/shared/navigation/overlay-nav/presentation/use-sequenced-open';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import {
  NEW_BACKLOG_MODAL,
  CATEGORIES_MODAL,
  PRIORITIES_MODAL,
  NEW_RECURRING_TASK_MODAL,
  NEW_TASK_MODAL,
  STATUSES_MODAL,
  TEMPLATES_MODAL,
} from './modal-ids';

const OPTIONS: readonly {
  label: string;
  modal: string;
  icon: LucideIcon;
  shortcut?: string;
}[] = [
  { label: 'Zadanie', modal: NEW_TASK_MODAL, icon: ListChecks, shortcut: 'N' },
  {
    label: 'Zadanie cykliczne',
    modal: NEW_RECURRING_TASK_MODAL,
    icon: Repeat,
    shortcut: 'C',
  },
  { label: 'Do backlogu', modal: NEW_BACKLOG_MODAL, icon: Inbox },
  { label: 'Szablony', modal: TEMPLATES_MODAL, icon: FileText },
  { label: 'Kategorie', modal: CATEGORIES_MODAL, icon: Tag },
  { label: 'Priorytety', modal: PRIORITIES_MODAL, icon: Flag },
  { label: 'Statusy zadań', modal: STATUSES_MODAL, icon: Settings2 },
];

const KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/** Arrow, Home and End keys move focus between the menu items. */
export const moveFocus = (e: KeyboardEvent<HTMLElement>) => {
  if (!KEYS.includes(e.key)) return;
  const items = [
    ...e.currentTarget.querySelectorAll<HTMLElement>(
      '[role="menuitem"],[role="menuitemradio"]',
    ),
  ];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  const target =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? last
        : e.key === 'ArrowDown'
          ? (at + 1) % items.length
          : (at - 1 + items.length) % items.length;
  e.preventDefault();
  items[target]?.focus();
};

/** "Dodaj" trigger + chooser of what to create; task options open their form, metadata options open their list (which leads to the form). */
export const AddMenu = ({
  children,
  side,
  ...trigger
}: Omit<ComponentProps<typeof Popover.Trigger>, 'type'> & {
  side: 'top' | 'bottom';
}) => {
  const { open, setOpen, openModal } = usePopoverOpen(`add-menu:${side}`);
  const sequenced = useSequencedOpen(`add-menu:${side}`, open, setOpen);
  return (
    <Popover.Root modal {...sequenced}>
      <Popover.Trigger {...trigger} aria-haspopup="menu">
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-e2e="time:add-menu"
          side={side}
          align="end"
          sideOffset={8}
          collisionPadding={16}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)
              .querySelector<HTMLElement>('[role="menuitem"]')
              ?.focus();
          }}
          className="z-(--z-popover) w-52 animate-pop-in rounded-2xl border border-line bg-card p-2 shadow-popover focus:outline-none motion-reduce:animate-none"
        >
          <div
            role="menu"
            aria-label="Dodaj"
            onKeyDown={moveFocus}
            className="flex flex-col gap-1"
          >
            {OPTIONS.map(({ label, modal, icon: Icon, shortcut }) => (
              <button
                key={modal}
                type="button"
                role="menuitem"
                data-e2e={`time:add-option:${modal}`}
                aria-label={label}
                aria-keyshortcuts={shortcut}
                onClick={() => openModal(modal)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                )}
              >
                <Icon className="h-4 w-4 text-ink-soft" aria-hidden="true" />
                {label}
                {shortcut && (
                  <kbd className="ml-auto rounded-md border border-line px-1.5 text-xs text-ink-soft max-md:hidden">
                    {shortcut}
                  </kbd>
                )}
              </button>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};
