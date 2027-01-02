import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import { cn } from '@repo/react-kit/cn';
import { ScreenHeader } from '@/shared/ui/layout';
import { PanText } from '@/shared/ui/pan-text';
import { todayDay, type Period } from '@/shared/period/period';
import {
  periodHeadingLabel,
  periodLabel,
} from '@/shared/period-control/domain/format';
import { AddMenu, ADD_BUTTON } from './add-menu';
import { StatsButton } from '@/shared/ui/stats-button';
import { FiltersButton } from './filters-button';
import type { FinanceSection } from '../domain/section';

/**
 * Headline "Finanse <period>"; the period is changed in the filters panel,
 * so its button shows on every section.
 */
export const Header = ({
  section,
  period,
}: {
  section: FinanceSection;
  period: Period;
}) => (
  <div className="px-gutter-inset">
    <span role="status" className="sr-only">
      {periodLabel(period)}
    </span>
    <ScreenHeader
      eyebrow="Finanse"
      // Smaller than other screens: a whole period has to sit next to the buttons.
      titleClassName="text-3xl leading-tight lg:text-4xl"
      title={
        <>
          <span className="sr-only">Finanse {periodLabel(period)}</span>
          {/* Reduced motion: no panning, the rest ends in an ellipsis. */}
          <PanText
            text={periodHeadingLabel(period, todayDay())}
            data-e2e="finance:period"
            aria-hidden="true"
            title={periodLabel(period)}
            className="block pb-1 motion-reduce:text-ellipsis"
            textClassName="hover:[animation-play-state:paused]"
          />
        </>
      }
      action={
        <>
          <StatsButton />
          <FiltersButton section={section} />
          <AddMenu
            side="bottom"
            section={section}
            data-e2e="finance:expense-new"
            title={
              section === 'expenses'
                ? 'Dodaj (N wydatek, C cykliczny)'
                : undefined
            }
            className={cn(ADD_BUTTON, 'h-11 shrink-0 px-4 max-md:hidden')}
          >
            <AddEditIcon className="h-4 w-4" />
            Dodaj
          </AddMenu>
        </>
      }
    />
  </div>
);
