import { periodTitle } from '../domain/period';
import { activeFilterCount, describeFilters } from '../domain/filters';
import type { Period } from '@/shared/period/period';
import { useContext } from './context';

/** Empty-card message naming the active filters; `null` while nothing narrows. */
export const useFilteredEmpty = (period: Period): string | null => {
  const ctx = useContext();
  const filters = ctx.useFilters();
  const categories = ctx.useCategories();
  if (activeFilterCount(filters) === 0) return null;
  return `Żaden wydatek nie pasuje do: ${describeFilters(filters, categories)}. Okres: ${periodTitle(period)}.`;
};
