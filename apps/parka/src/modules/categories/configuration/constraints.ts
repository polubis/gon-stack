import { CATEGORY_PALETTE } from '@/shared/category-palette/palette';
import type { CategoryIconId } from '@/shared/ui/category-icon-ids';

export const FEATURE_NAME = 'Categories';

export const NAME_MAX_LENGTH = 40;

export const COLORS = CATEGORY_PALETTE;

/** Suggested categories; `name` is stored as the `category.<slug>` symbol. */
export const DEFAULT_CATEGORIES: readonly {
  slug: string;
  icon: CategoryIconId;
  color: string;
}[] = [
  { slug: 'groceries', icon: 'cart', color: CATEGORY_PALETTE[0] },
  { slug: 'transport', icon: 'car', color: CATEGORY_PALETTE[1] },
  { slug: 'bills', icon: 'receipt', color: CATEGORY_PALETTE[2] },
  { slug: 'fun', icon: 'popcorn', color: CATEGORY_PALETTE[3] },
  { slug: 'health', icon: 'heart', color: CATEGORY_PALETTE[4] },
  { slug: 'other', icon: 'sparkles', color: CATEGORY_PALETTE[7] },
];

export const ERROR_CODES = {
  load: 'CATEGORIES_LOAD',
  render: 'CATEGORIES_RENDER',
  notFound: 'CATEGORY_NOT_FOUND',
} as const;

/** Icon search phrase, as long as other search phrases. */
export const QUERY_MAX_LENGTH = 100;
