import {
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
} from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  CalendarClock,
  Camera,
  Repeat,
  Receipt,
  Tag,
  TrendingUp,
  Upload,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  NEW_INCOME_MODAL,
  NEW_INVESTMENT_MODAL,
  SOURCES_MODAL,
} from '@/modules/wealth/presentation/modal-ids';
import { CATEGORIES_LIST_MODAL } from '@/modules/categories/presentation/modal-ids';
import { useSequencedOpen } from '@/shared/navigation/overlay-nav/presentation/use-sequenced-open';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import { navigateTo } from '@/shared/router/navigation';
import { APP_ROUTER } from '@/shared/router/routes';
import { stashReceipt } from '@/shared/receipt-handoff/receipt-handoff';

type Option = {
  id: string;
  label: string;
  icon: LucideIcon;
  shortcut?: string;
} & (
  | { href: string }
  | { modal: string }
  | { pick: 'photo' | 'file' }
  | { section: WealthTarget; form: string }
);

/** Finance section a wealth entry lives in; picking it shows that section first. */
export type WealthTarget = 'income' | 'investments';

const OPTIONS: readonly Option[] = [
  {
    id: 'expense',
    label: 'Wydatek',
    icon: Receipt,
    shortcut: 'N',
    href: APP_ROUTER.newExpense(),
  },
  {
    id: 'recurring',
    label: 'Wydatek cykliczny',
    icon: Repeat,
    shortcut: 'C',
    href: APP_ROUTER.newExpense({ type: 'recurring' }),
  },
  {
    id: 'income',
    label: 'Przychód',
    icon: Wallet,
    section: 'income',
    form: NEW_INCOME_MODAL,
  },
  {
    id: 'investment',
    label: 'Inwestycja',
    icon: TrendingUp,
    section: 'investments',
    form: NEW_INVESTMENT_MODAL,
  },
  { id: 'photo', label: 'Ze zdjęcia', icon: Camera, pick: 'photo' },
  { id: 'file', label: 'Z pliku', icon: Upload, pick: 'file' },
  {
    id: 'category',
    label: 'Kategorie',
    icon: Tag,
    modal: CATEGORIES_LIST_MODAL,
  },
  {
    id: 'sources',
    label: 'Źródła przychodów',
    icon: CalendarClock,
    section: 'income',
    form: SOURCES_MODAL,
  },
];

const KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

export const ITEM =
  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** Arrow, Home and End keys move focus between the menu items. */
export const moveFocus = (e: KeyboardEvent<HTMLElement>) => {
  if (!KEYS.includes(e.key)) return;
  const items = [
    ...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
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

/**
 * "Dodaj" trigger + chooser: expense and recurring expense pages, income and
 * investment forms, income sources and category popups.
 */
export const AddMenu = ({
  children,
  side,
  onSection,
  ...trigger
}: Omit<ComponentProps<typeof Popover.Trigger>, 'type'> & {
  side: 'top' | 'bottom';
  /** Shows the section of a picked wealth entry. */
  onSection: (section: WealthTarget) => void;
}) => {
  const {
    open,
    setOpen,
    openModal: openFromMenu,
  } = usePopoverOpen(`add-menu:${side}`);
  const sequenced = useSequencedOpen(`add-menu:${side}`, open, setOpen);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const onPicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await stashReceipt(file);
    navigateTo(APP_ROUTER.newExpense());
  };

  return (
    <>
      <Popover.Root modal {...sequenced}>
        <Popover.Trigger {...trigger} aria-haspopup="menu">
          {children}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            data-e2e="finance:add-menu"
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
            className="z-(--z-popover) w-56 animate-pop-in rounded-2xl border border-line bg-card p-2 shadow-popover focus:outline-none motion-reduce:animate-none"
          >
            <div
              role="menu"
              aria-label="Dodaj"
              onKeyDown={moveFocus}
              className="flex flex-col gap-1"
            >
              {OPTIONS.map((option) => {
                const content = (
                  <>
                    <option.icon
                      className="h-4 w-4 text-ink-soft"
                      aria-hidden="true"
                    />
                    {option.label}{' '}
                    {option.shortcut && (
                      <kbd className="ml-auto rounded-md border border-line px-1.5 text-xs text-ink-soft max-md:hidden">
                        {option.shortcut}
                      </kbd>
                    )}
                  </>
                );
                return 'href' in option ? (
                  <a
                    key={option.label}
                    role="menuitem"
                    data-e2e={`finance:add-option:${option.id}`}
                    href={option.href}
                    title={
                      option.shortcut
                        ? `${option.label} (${option.shortcut})`
                        : undefined
                    }
                    aria-keyshortcuts={option.shortcut}
                    className={ITEM}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    key={option.label}
                    type="button"
                    role="menuitem"
                    data-e2e={`finance:add-option:${option.id}`}
                    onClick={() => {
                      if ('modal' in option) openFromMenu(option.modal);
                      else if ('section' in option) {
                        onSection(option.section);
                        openFromMenu(option.form);
                      } else {
                        setOpen(false);
                        (option.pick === 'photo'
                          ? cameraRef
                          : fileRef
                        ).current?.click();
                      }
                    }}
                    className={ITEM}
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        aria-label="Plik ze zdjęciem paragonu"
        onChange={onPicked}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label="Zdjęcie paragonu z aparatu"
        onChange={onPicked}
      />
    </>
  );
};

/** Look of the "Dodaj" trigger, same as the time module. */
export const ADD_BUTTON =
  'pressable cta shadow-cta inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold hover:bg-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2';
