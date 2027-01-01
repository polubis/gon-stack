import { type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { CalendarRange, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { useModal } from '@/shared/router/modal-stack';
import { useTextOverflow } from '@/shared/ui/use-text-overflow';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import { useTypedText } from '@/shared/ui/use-typed-text';
import {
  canGoNext,
  clampPeriod,
  containsDay,
  currentPeriod,
  fromInputValue,
  maxInputValue,
  PERIOD_KINDS,
  shiftPeriod,
  toInputValue,
  type Period,
  type PeriodKind,
} from '@/shared/period/period';
import { PERIOD_RANGE_MODAL } from '../configuration/constraints';
import {
  PERIOD_KIND_LABELS,
  periodLabel,
  periodShortLabel,
  pickerOptions,
} from '../domain/format';

const STEP_BUTTON =
  'pressable grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink shadow-card hover:bg-brand-softer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

const SEGMENT =
  'relative flex h-full items-center justify-center transition-colors hover:bg-hover-soft focus-visible:z-(--z-raised) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

const PANEL =
  'z-(--z-popover) rounded-2xl border border-line bg-card p-2 shadow-popover focus:outline-none';

const OPTION =
  'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** Reading pace of a panning label; it rests for the remaining share of a pass. */
const PAN_PX_PER_SECOND = 12;
const PAN_MOVING_SHARE = 0.64;
const PAN_MIN_SECONDS = 10;

const panStyle = (overflow: number): CSSProperties =>
  ({
    '--pan': `-${overflow}px`,
    animationDuration: `${Math.max(PAN_MIN_SECONDS, overflow / PAN_PX_PER_SECOND / PAN_MOVING_SHARE)}s`,
  }) as CSSProperties;

const JUMP_LABEL = {
  day: 'Wybierz dzień',
  week: 'Wybierz tydzień',
  month: 'Wybierz miesiąc',
  year: 'Wybierz rok',
  custom: 'Wybierz przedział',
} as const;

/** Soft dot marking what holds today; the text for readers sits on the control. */
const TodayDot = () => (
  <span
    aria-hidden="true"
    data-e2e="period-control:today-mark"
    className="size-1.5 shrink-0 rounded-full bg-brand"
  />
);

/** Arrow, Home and End keys move focus between the options of a list. */
const moveFocus = (e: KeyboardEvent<HTMLElement>) => {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll('button')];
  const at = items.indexOf(document.activeElement as HTMLButtonElement);
  const target =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? items.length - 1
        : Math.min(
            items.length - 1,
            Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)),
          );
  e.preventDefault();
  items[target]?.focus();
};

/** Centers the chosen option inside its own list; the page never scrolls. */
const centerSelected = (list: HTMLElement | null) => {
  const chosen = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!list || !chosen) return;
  list.scrollTop =
    chosen.offsetTop - list.clientHeight / 2 + chosen.clientHeight / 2;
};

/** Focus lands on the chosen option, without scrolling the page. */
const focusChosen = (e: Event) => {
  const chosen = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
    '[aria-pressed="true"]',
  );
  if (!chosen) return;
  e.preventDefault();
  chosen.focus({ preventScroll: true });
};

/**
 * The picker that fits the kind: a date field for a day, a list of periods
 * (later than the present only when `allowFuture`) for a week, month or year.
 */
const PeriodChoices = ({
  period,
  today,
  allowFuture,
  onPick,
}: {
  period: Period;
  today: string;
  allowFuture: boolean;
  onPick: (period: Period) => void;
}) => {
  const value = toInputValue(period);
  const present = toInputValue(currentPeriod(period.kind, today));
  const pick = (raw: string) => {
    const next = fromInputValue(period.kind, raw);
    if (next) onPick(allowFuture ? next : clampPeriod(next, today));
  };

  // An own range is picked in its modal, never in the popover.
  if (period.kind === 'custom') return null;

  if (period.kind === 'day') {
    return (
      <input
        data-e2e="period-control:day"
        type="date"
        aria-label={JUMP_LABEL.day}
        value={value}
        max={allowFuture ? undefined : maxInputValue('day', today)}
        onChange={(e) => pick(e.target.value)}
        className={cn(
          'h-11 w-full rounded-lg border bg-card px-3 text-sm [color-scheme:light_dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          value === present ? 'border-brand' : 'border-line-strong',
        )}
        data-today={value === present}
      />
    );
  }

  return (
    <ul
      aria-label={JUMP_LABEL[period.kind]}
      ref={centerSelected}
      onKeyDown={moveFocus}
      className="relative max-h-64 space-y-1 overflow-y-auto overscroll-contain py-1 pr-2 pl-1"
    >
      {pickerOptions(period, today, allowFuture).map((option) => {
        const selected = option.value === value;
        return (
          <li key={option.value}>
            <button
              type="button"
              data-e2e={`period-control:option:${option.value}`}
              aria-pressed={selected}
              aria-current={option.value === present ? 'date' : undefined}
              onClick={() => pick(option.value)}
              className={cn(
                OPTION,
                selected && 'bg-brand-soft font-semibold text-brand',
              )}
            >
              <span className="flex items-center gap-2">
                {option.label}
                {option.value === present && <TodayDot />}
              </span>
              {selected && <Check className="h-4 w-4" aria-hidden="true" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
};

type Props = {
  period: Period;
  today: string;
  onChange: (period: Period) => void;
  /** Forward and the pickers reach past `today`. Default: only up to today. */
  allowFuture?: boolean;
  /**
   * Own-range popup. Giving it adds the "Własny" kind; the control opens it
   * through the URL modal stack (`PERIOD_RANGE_MODAL`) while the period is
   * custom. Without it the kinds are day, week, month and year.
   */
  renderRange?: (range: {
    period: Period;
    today: string;
    onPick: (period: Period) => void;
  }) => ReactNode;
  /**
   * Whether this control mounts the own-range popup. Two controls on screen
   * (the page one and the one in the filters) share one popup: the page one
   * hands it over while the filters are open. Default: it does.
   */
  hostsRange?: boolean;
};

const KINDS_WITHOUT_RANGE: readonly PeriodKind[] = PERIOD_KINDS.filter(
  (kind) => kind !== 'custom',
);

/**
 * Picks the covered period: steps back and forward in the arrows and,
 * between them, the active period (three quarters) split from a range icon
 * (one quarter). The period opens the picker of its kind, the icon lists the
 * kinds and "Dziś". Shared by finance and tasks; the scope state stays in the
 * consumer.
 */
export const PeriodControl = ({
  period,
  today,
  onChange,
  allowFuture = false,
  renderRange,
  hostsRange = true,
}: Props) => {
  const { open: valueOpen, setOpen: setValueOpen } = usePopoverOpen(
    'period-control:value',
  );
  const {
    open: kindOpen,
    setOpen: setKindOpen,
    openModal: openFromKind,
  } = usePopoverOpen('period-control:kind');
  const range = useModal(PERIOD_RANGE_MODAL);
  const own = period.kind === 'custom';
  const current = containsDay(period, today);
  const next = allowFuture || canGoNext(period, today);
  const kinds = renderRange ? PERIOD_KINDS : KINDS_WITHOUT_RANGE;
  const shortLabel = periodShortLabel(period);
  const typedLabel = useTypedText(shortLabel);
  const { boxRef, textRef, overflow } = useTextOverflow();
  // The text stands still while it swaps; a new one pans from its start.
  const pans = overflow > 0 && typedLabel === shortLabel;
  const fit = (value: Period) =>
    allowFuture ? value : clampPeriod(value, today);

  return (
    <div
      role="group"
      aria-label="Zakres czasu"
      className="mx-auto flex w-full max-w-sm items-center gap-2 p-1 md:max-w-lg"
    >
      <button
        type="button"
        data-e2e="period-control:prev"
        aria-label="Poprzedni okres"
        onClick={() => onChange(shiftPeriod(period, -1))}
        className={STEP_BUTTON}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <Popover.Root
        modal
        open={valueOpen && !own}
        onOpenChange={(open) => {
          if (own) {
            if (open) range.open();
            return;
          }
          setValueOpen(open);
        }}
      >
        <Popover.Anchor asChild>
          <div className="flex h-11 min-w-0 flex-1 rounded-full border border-line bg-card text-sm font-semibold shadow-card">
            <Popover.Trigger
              data-e2e="period-control:value"
              aria-label={`${JUMP_LABEL[period.kind]}: ${periodLabel(period)}${current ? ' (dziś)' : ''}`}
              className={cn(
                SEGMENT,
                'group min-w-0 basis-3/4 gap-2 rounded-l-full pl-4 pr-2',
              )}
            >
              {current && <TodayDot />}
              {/* One line always. Too long: it pans; with reduced motion the
                  user scrolls it sideways instead. */}
              <span
                ref={boxRef}
                data-e2e="period-control:label"
                className="min-w-0 overflow-hidden text-center whitespace-nowrap tabular-nums motion-reduce:overflow-x-auto motion-reduce:[scrollbar-width:none]"
                aria-hidden="true"
              >
                <span
                  ref={textRef}
                  className={cn(
                    'inline-block',
                    pans &&
                      'animate-pan group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] group-active:[animation-play-state:paused] motion-reduce:animate-none',
                  )}
                  style={pans ? panStyle(overflow) : undefined}
                >
                  {typedLabel}
                </span>
              </span>
            </Popover.Trigger>

            <Popover.Root modal open={kindOpen} onOpenChange={setKindOpen}>
              <Popover.Trigger
                data-e2e="period-control:kind"
                aria-label={`Zakres: ${PERIOD_KIND_LABELS[period.kind]}`}
                className={cn(
                  SEGMENT,
                  'basis-1/4 rounded-r-full border-l border-line pr-1',
                )}
              >
                <CalendarRange
                  className="h-5 w-5 text-ink-soft"
                  aria-hidden="true"
                />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  onOpenAutoFocus={focusChosen}
                  onKeyDown={moveFocus}
                  align="end"
                  sideOffset={4}
                  collisionPadding={16}
                  className={cn(PANEL, 'w-44')}
                >
                  <ul aria-label="Zakres" className="space-y-1">
                    {kinds.map((kind) => (
                      <li key={kind}>
                        <button
                          type="button"
                          data-e2e={`period-control:preset:${kind}`}
                          aria-pressed={kind === period.kind}
                          onClick={() => {
                            if (kind !== period.kind)
                              onChange(currentPeriod(kind, today));
                            if (kind === 'custom')
                              openFromKind(PERIOD_RANGE_MODAL);
                            else setKindOpen(false);
                          }}
                          className={cn(
                            OPTION,
                            kind === period.kind &&
                              'bg-brand-soft font-semibold text-brand',
                          )}
                        >
                          {PERIOD_KIND_LABELS[kind]}
                          {kind === period.kind && (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    data-e2e="period-control:today"
                    onClick={() => {
                      onChange(currentPeriod(period.kind, today));
                      setKindOpen(false);
                    }}
                    className={cn(OPTION, 'mt-1 border-t border-line pt-2')}
                  >
                    Dziś
                  </button>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            onOpenAutoFocus={focusChosen}
            data-e2e="period-control:jump"
            align="center"
            sideOffset={4}
            collisionPadding={16}
            className={cn(PANEL, 'w-(--radix-popper-anchor-width) min-w-56')}
          >
            <PeriodChoices
              period={period}
              today={today}
              allowFuture={allowFuture}
              onPick={(picked) => {
                onChange(picked);
                setValueOpen(false);
              }}
            />
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      {hostsRange &&
        range.isOpen &&
        own &&
        renderRange?.({ period, today, onPick: onChange })}

      <span role="status" className="sr-only">
        {periodLabel(period)}
      </span>

      <button
        type="button"
        data-e2e="period-control:next"
        aria-label="Następny okres"
        disabled={!next}
        onClick={() => onChange(fit(shiftPeriod(period, 1)))}
        className={STEP_BUTTON}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};
