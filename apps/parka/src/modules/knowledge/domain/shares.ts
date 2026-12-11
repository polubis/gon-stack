import type { CatalogId, ReelId, TopicId } from './models';

/** What a save does with the password of a link. */
export type ShareSecret =
  { action: 'keep' } | { action: 'clear' } | { action: 'set'; value: string };

/** A link to a tree of catalogs, lessons (topics) and reels, as its owner sees it. */
export type Share = {
  id: string;
  slug: string;
  name: string;
  hasPassword: boolean;
  /** ISO time the link stops working; `null` = no time limit. */
  expiresAt: string | null;
  /** Opens allowed; `null` = unlimited. */
  maxViews: number | null;
  viewCount: number;
  createdAt: string;
  catalogIds: CatalogId[];
  topicIds: TopicId[];
  reelIds: ReelId[];
  /** Lesson of each picked reel. */
  reelTopics: Record<string, TopicId>;
};

/** What the form asks for; the server answers with a `Share`. */
export type ShareInput = {
  name: string;
  /** Empty = the server picks a random address. */
  slug: string;
  password: ShareSecret;
  expiresAt: string | null;
  maxViews: number | null;
  resetViews: boolean;
  catalogIds: CatalogId[];
  topicIds: TopicId[];
  reelIds: ReelId[];
};

/** Where reading the owner's links stands. */
export type SharesStatus = 'idle' | 'loading' | 'ready' | 'error';

/** A rejected save with what was typed, so the form comes back filled; `shareId` `null` = a new link. */
export type ShareDraft = { shareId: string | null; input: ShareInput };

export type ShareStatus = 'active' | 'expired' | 'exhausted';

/** Whether the link still opens; time and view limits both apply. */
export const shareStatus = (share: Share, now: number): ShareStatus =>
  share.expiresAt !== null && Date.parse(share.expiresAt) <= now
    ? 'expired'
    : share.maxViews !== null && share.viewCount >= share.maxViews
      ? 'exhausted'
      : 'active';

/** Public address of a link on this origin. */
export const shareUrl = (origin: string, slug: string): string =>
  `${origin}/share/${slug}/`;

/** The link as it shows before the server answers: the form's values over what was there. */
export const shareFromInput = (
  input: ShareInput,
  id: string,
  previous?: Share,
): Share => ({
  id,
  slug: input.slug || previous?.slug || '…',
  name: input.name,
  hasPassword:
    input.password.action === 'set'
      ? true
      : input.password.action === 'clear'
        ? false
        : (previous?.hasPassword ?? false),
  expiresAt: input.expiresAt,
  maxViews: input.maxViews,
  viewCount: input.resetViews ? 0 : (previous?.viewCount ?? 0),
  createdAt: previous?.createdAt ?? new Date().toISOString(),
  catalogIds: input.catalogIds,
  topicIds: input.topicIds,
  reelIds: input.reelIds,
  reelTopics: previous?.reelTopics ?? {},
});
