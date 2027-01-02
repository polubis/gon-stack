import { AddEditIcon } from '@/shared/ui/add-edit-icon';
import { cn } from '@repo/react-kit/cn';
import { ScreenHeader } from '@/shared/ui/layout';
import { useOwnerEyebrow } from '@/modules/settings/presentation/owner-eyebrow';
import { AddMenu, ADD_BUTTON } from './add-menu';
import { StatsButton } from '@/shared/ui/stats-button';
import { FiltersButton } from './filters-button';
import type { FinanceSection } from '../domain/section';

/** Filters narrow only expenses, so the button shows on that section alone. */
export const Header = ({ section }: { section: FinanceSection }) => {
  const eyebrow = useOwnerEyebrow('Twoje');
  return (
    <div className="px-gutter-inset">
      <ScreenHeader
        title="Finanse"
        eyebrow={eyebrow}
        action={
          <>
            <StatsButton />
            {section === 'expenses' ? <FiltersButton /> : null}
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
};
