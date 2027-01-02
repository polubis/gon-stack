import type { KeyboardEvent } from 'react';
import { cn } from '@repo/react-kit/cn';
import { NavIndicator } from '@/shared/navigation/app-nav/presentation/nav-indicator';
import {
  FINANCE_SECTIONS,
  SECTION_LABEL,
  type FinanceSection,
} from '../domain/section';

const KEYS = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];

/** Ids tying a section tab to the one panel it switches. */
export const sectionTabId = (section: FinanceSection) =>
  `finance-section-${section}`;
export const SECTION_PANEL_ID = 'finance-section-panel';

/**
 * Tabs of the finance sections: text only, one low row of three equal cells,
 * all fit at 320. The highlight slides like in the main nav. From 768 the bar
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
      className="rounded-full border border-line bg-card p-1 shadow-card md:w-fit md:self-center"
    >
      <div className="relative grid grid-cols-3 gap-1">
        <NavIndicator
          axis="x"
          index={FINANCE_SECTIONS.indexOf(value)}
          e2eId="finance:section-indicator"
          className="h-full w-[calc((100%-2*var(--spacing))/3)]"
        />
        {FINANCE_SECTIONS.map((section) => {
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
                'relative min-w-0 truncate rounded-full px-1 py-1.5 text-center font-medium transition-colors duration-300 ease-enter focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none sm:px-3 md:px-4',
                selected
                  ? 'text-on-brand'
                  : 'text-ink-soft hover:bg-hover hover:text-ink',
              )}
            >
              {/* Size on the label: `cn` would merge a custom size away beside a colour. */}
              <span className="text-sm">{SECTION_LABEL[section]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
