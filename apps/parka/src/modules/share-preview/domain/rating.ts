import type { RATING_CATEGORIES } from '@schemas/knowledge-share-rating';
import type { ReelId } from '@/modules/knowledge/domain/models';

export type RatingCategory = (typeof RATING_CATEGORIES)[number];

/** The visitor's own rating of each rated reel; absent = not rated. */
export type Ratings = Readonly<Partial<Record<ReelId, RatingCategory>>>;

export const withRating = (
  ratings: Ratings,
  reelId: ReelId,
  category: RatingCategory | undefined,
): Ratings => {
  const next = { ...ratings };
  if (category) next[reelId] = category;
  else delete next[reelId];
  return next;
};
