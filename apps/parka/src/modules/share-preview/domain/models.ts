export type SharedReel = { id: string; body: string };
export type SharedTopic = {
  id: string;
  title: string;
  description: string;
  reels: SharedReel[];
};
export type SharedCatalog = {
  id: string;
  name: string;
  description: string;
  topics: SharedTopic[];
};
export type SharedTree = {
  name: string;
  /** ISO time the link stops working; `null` = no time limit. */
  expiresAt: string | null;
  /** Opens left including none after this one; `null` = no limit. */
  remainingViews: number | null;
  catalogs: SharedCatalog[];
};

/** What opening a link ended with; only `ok` carries content. */
export type OpenResult =
  | { kind: 'ok'; tree: SharedTree }
  | { kind: 'password-required' }
  | { kind: 'wrong-password' }
  | { kind: 'not-found' }
  | { kind: 'gone'; reason: 'expired' | 'exhausted' }
  | { kind: 'locked'; retryAfter: number };
