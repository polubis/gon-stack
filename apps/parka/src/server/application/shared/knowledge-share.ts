import type { SupabaseServer } from '@/shared/data-sources/supabase-server';
import { BadRequest } from '../core/error-handling';
import { fromSupabaseError } from '../adapter/supabase';

/** No password, no hash, no counters of failures: only what the owner may read. */
export const SHARE_COLUMNS =
  'id, slug, name, has_password, expires_at, max_views, view_count, created_at, knowledge_share_items(catalog_id, topic_id, reel_id, knowledge_reels(topic_id))';

type ShareRow = {
  id: string;
  slug: string;
  name: string;
  has_password: boolean | null;
  expires_at: string | null;
  max_views: number | null;
  view_count: number;
  created_at: string;
  knowledge_share_items: {
    catalog_id: string | null;
    topic_id: string | null;
    reel_id: string | null;
    /** Many-to-one: the reel of a reel item (null for the other kinds). */
    knowledge_reels: { topic_id: string } | null;
  }[];
};

const ids = (
  items: ShareRow['knowledge_share_items'],
  key: 'catalog_id' | 'topic_id' | 'reel_id',
): string[] => items.flatMap((i) => (i[key] ? [i[key]] : []));

export const toShare = (row: ShareRow) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  hasPassword: row.has_password ?? false,
  expiresAt: row.expires_at,
  maxViews: row.max_views,
  viewCount: row.view_count,
  createdAt: row.created_at,
  catalogIds: ids(row.knowledge_share_items, 'catalog_id'),
  topicIds: ids(row.knowledge_share_items, 'topic_id'),
  reelIds: ids(row.knowledge_share_items, 'reel_id'),
  reelTopics: Object.fromEntries(
    row.knowledge_share_items.flatMap((i) =>
      i.reel_id && i.knowledge_reels
        ? [[i.reel_id, i.knowledge_reels.topic_id]]
        : [],
    ),
  ),
});

type Selection = {
  catalogIds: string[];
  topicIds: string[];
  reelIds: string[];
};

/** Every picked id must be a row of the owner (RLS hides the rest). */
export const assertOwnSelection = async (
  db: SupabaseServer,
  userId: string,
  { catalogIds, topicIds, reelIds }: Selection,
): Promise<void> => {
  const unique = (list: string[]) => [...new Set(list)];
  const checks = [
    ['knowledge_catalogs', unique(catalogIds)],
    ['knowledge_topics', unique(topicIds)],
    ['knowledge_reels', unique(reelIds)],
  ] as const;
  for (const [table, wanted] of checks) {
    if (wanted.length === 0) continue;
    const { data, error } = await db
      .from(table)
      .select('id')
      .eq('user_id', userId)
      .in('id', wanted);
    if (error) throw fromSupabaseError(error);
    if ((data?.length ?? 0) !== wanted.length)
      throw new BadRequest(undefined, 'Selection contains unknown items');
  }
};

/** A time limit must lie ahead; an unchanged, already stored one is left alone. */
export const assertFutureExpiry = (
  expiresAt: string | null,
  stored: string | null = null,
): void => {
  if (expiresAt === null) return;
  const next = Date.parse(expiresAt);
  if (stored !== null && Date.parse(stored) === next) return;
  if (next <= Date.now())
    throw new BadRequest(undefined, 'Expiry must be in the future');
};
