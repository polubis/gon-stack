import { CATEGORY_PALETTE } from '@/shared/category-palette/palette';

export const FEATURE_NAME = 'Knowledge';

export const NAME_MAX_LENGTH = 40;
export const CATALOG_NAME_MAX_LENGTH = 80;
export const TAG_MAX_LENGTH = 30;
export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 750;
export const REEL_MAX_LENGTH = 12000;
export const QUERY_MAX_LENGTH = 100;

/** Topics a card shows before "Pokaż wszystkie". */
export const TOPICS_PREVIEW = 6;

/** Colour presets of a category (same palette as the other modules). */
export const CATEGORY_COLORS = CATEGORY_PALETTE;

export const SKELETON_ROWS = 5;

export const ERROR_CODES = {
  load: 'KNOWLEDGE_LOAD',
  render: 'KNOWLEDGE_RENDER',
} as const;
