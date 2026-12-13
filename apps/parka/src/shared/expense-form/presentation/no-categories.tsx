import { Plus, Tags } from 'lucide-react';
import type { E2eId } from '@/__e2e__/selectors';
import { Button } from '@/shared/ui/controls';
import { EmptyState } from '@/shared/ui/empty-state';

/**
 * Shown by the expense forms while the user owns no category. The action opens
 * the categories list over the form, so what was typed stays.
 */
export const NoCategories = ({
  onManage,
  'data-e2e': dataE2e,
}: {
  onManage: () => void;
  'data-e2e': E2eId;
}) => (
  <EmptyState
    data-e2e={dataE2e}
    variant="card"
    className="shrink-0"
    icon={Tags}
    title="Nie masz jeszcze kategorii"
    description="Bez kategorii nie zapiszesz wydatku. Wpisane dane zostaną w formularzu."
    action={
      <Button
        className="w-auto px-3 py-2"
        data-e2e="expense-form:no-categories-add"
        onClick={onManage}
      >
        <Plus className="h-4 w-4" aria-hidden="true" /> Dodaj kategorię
      </Button>
    }
  />
);
