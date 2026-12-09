export const SORT_DIRECTIONS = ['asc', 'desc'] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const SORT_DIRECTION_LABELS: Record<SortDirection, string> = {
  asc: 'Rosnąco',
  desc: 'Malejąco',
};

/** Query param of the direction, shared by every module. */
export const DIRECTION_PARAM = 'dir';

/** Direction of the URL value; anything unknown falls back to the field's natural one. */
export const directionOf = (
  value: string | null,
  natural: SortDirection,
): SortDirection => SORT_DIRECTIONS.find((d) => d === value) ?? natural;

/** `list` is in its natural order: reversed when the chosen direction differs. */
export const directed = <T>(
  list: T[],
  natural: SortDirection,
  direction: SortDirection,
): T[] => (direction === natural ? list : list.reverse());
