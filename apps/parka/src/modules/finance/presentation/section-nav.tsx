import type { KeyboardEvent } from 'react';
import {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  FINANCE_SECTIONS,
  SECTION_LABEL,
  type FinanceSection,
} from '../domain/section';

const ICON: Record<FinanceSection, LucideIcon> = {
  overview: LayoutDashboard,
  expenses: Receipt,
  income: Wallet,
  investments: TrendingUp,
};

const KEYS = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];

/** Ids tying a section tab to the one panel it switches. */
export const sectionTabId = (section: FinanceSection) =>
  `finance-section-${section}`;
export const SECTION_PANEL_ID = 'finance-section-panel';

/**
 * Tabs of the finance sections. Phones: four equal cells, icon over a small
 * label, so all fit at 320. From 640: icon beside the label. From 768 the bar
 * hugs its content. Arrows, Home and End move between tabs (roving focus).
 */
export const SectionNav = ({
  value,
  onChange,
}: {
  value: FinanceSection;
  onChange: (section: FinanceSection) => void;
}) => {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!KEYS.includes(event.key)) return;
    const at = FINANCE_SECTIONS.indexOf(value);
    const last = FINANCE_SECTIONS.length - 1;
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? last
          : (at +
              (event.key === 'ArrowRight' ? 1 : -1) +
              FINANCE_SECTIONS.length) %
            FINANCE_SECTIONS.length;
    event.preventDefault();
    onChange(FINANCE_SECTIONS[target]!);
    event.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [target]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Sekcje finansów"
      onKeyDown={move}
      className="flex gap-1 rounded-3xl border border-line bg-card p-1 shadow-card md:w-fit md:self-center md:rounded-full"
    >
      {FINANCE_SECTIONS.map((section) => {
        const Icon = ICON[section];
        const selected = section === value;
        return (
          <button
            key={section}
            type="button"
            role="tab"
            id={sectionTabId(section)}
            aria-selected={selected}
            aria-controls={SECTION_PANEL_ID}
            tabIndex={selected ? 0 : -1}
            data-e2e={`finance:section:${section}`}
            onClick={() => onChange(section)}
            className={cn(
              'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-3 sm:py-2 md:flex-none md:px-4',
              selected
                ? 'cta shadow-cta'
                : 'text-ink-soft hover:bg-hover hover:text-ink',
            )}
          >
            <Icon
              className="h-5 w-5 shrink-0 sm:h-4 sm:w-4"
              aria-hidden="true"
            />
            {/* Size on the label: `cn` would merge a custom size away beside a colour. */}
            <span className="max-w-full truncate text-caption sm:text-sm">
              {SECTION_LABEL[section]}
            </span>
          </button>
        );
      })}
    </div>
  );
};
