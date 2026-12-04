import { MIXED_CATEGORY_LABEL } from '@/shared/i18n/category-label';
import type { Category, CategoryId } from '../domain/models';

export const FEATURE_NAME = 'Dashboard';

/** Category legend rows shown before "Pokaż wszystkie". */
export const MAX_VISIBLE_CATEGORIES = 6;

/** Expense rows shown before "Pokaż wszystkie". */
export const MAX_VISIBLE_EXPENSES = 6;

/** Fixed list box (6 rows of 3.5rem + 3 day headings of 2rem + dividers): nothing shifts. */
export const EXPENSES_LIST_HEIGHT = 'h-[calc(6*3.5rem+3*2rem+0.5rem)]';

/** Y-axis rows of the spending chart. */
export const CHART_TICKS = 4;

/** Anchor of the limits widget; the KPI link scrolls to it. */
export const LIMITS_SECTION_ID = 'limits';

export const DEFAULT_CATEGORY_LIMIT = 300;
export const DEFAULT_TOTAL_LIMIT = 3000;
export const DEFAULT_ALERT_AT = 80;

/** Progress at which a limit turns from brand to warning. */
export const WARN_PCT = 80;

/** Shown for expenses when the user has no matching category. */
export const UNCATEGORIZED: Category = {
  id: '' as CategoryId,
  name: 'Bez kategorii',
  icon: 'sparkles',
  color: 'var(--track-strong)',
};

/** Shown for an expense whose products span several categories. */
export const MIXED_CATEGORY: Category = {
  id: '' as CategoryId,
  name: MIXED_CATEGORY_LABEL,
  icon: 'receipt',
  color: 'var(--track-strong)',
};

export const ERROR_CODES = {
  load: 'DASHBOARD_LOAD',
  render: 'DASHBOARD_RENDER',
} as const;

/** Longest search phrase of the filters panel. */
export const QUERY_MAX_LENGTH = 100;
