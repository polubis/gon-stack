/**
 * List rows reach the edge of their tile: the list bleeds out of the tile
 * padding (`list`) and each row takes that padding back (`row`), so a change
 * flash spans the whole width, square. `card` = `Card` (p-4), `modal` = modal frame.
 */
export const LIST_BLEED = {
  card: { list: '-mx-4', row: 'px-4' },
  modal: { list: 'modal-bleed-5', row: 'modal-px-5' },
} as const;

export type ListBleed = keyof typeof LIST_BLEED;
