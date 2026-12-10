/**
 * The access tree of a link. Three kinds of picks, each covering what is under it:
 * a catalog (all its lessons and reels, also later ones), a lesson (all its
 * reels) or a single reel. Ids are plain strings so the rules stay generic.
 */
export type Selection = {
  catalogs: ReadonlySet<string>;
  topics: ReadonlySet<string>;
  reels: ReadonlySet<string>;
};

/** The shape of the tree, as far as it is known. */
export type Tree = {
  topicsOf: (catalogId: string) => string[];
  catalogOf: (topicId: string) => string;
  /** Reels of a lesson; only lessons whose reels were loaded can be split. */
  reelsOf: (topicId: string) => string[];
  topicOf: (reelId: string) => string | undefined;
};

export type Check = 'all' | 'some' | 'none';

export const EMPTY_SELECTION: Selection = {
  catalogs: new Set(),
  topics: new Set(),
  reels: new Set(),
};

const copy = (selection: Selection) => ({
  catalogs: new Set(selection.catalogs),
  topics: new Set(selection.topics),
  reels: new Set(selection.reels),
});

export const countSelected = (selection: Selection): number =>
  selection.catalogs.size + selection.topics.size + selection.reels.size;

export const catalogCheck = (
  selection: Selection,
  tree: Tree,
  catalogId: string,
): Check => {
  if (selection.catalogs.has(catalogId)) return 'all';
  const some = tree
    .topicsOf(catalogId)
    .some(
      (topicId) =>
        selection.topics.has(topicId) ||
        [...selection.reels].some((reelId) => tree.topicOf(reelId) === topicId),
    );
  return some ? 'some' : 'none';
};

export const topicCheck = (
  selection: Selection,
  tree: Tree,
  topicId: string,
): Check => {
  if (
    selection.topics.has(topicId) ||
    selection.catalogs.has(tree.catalogOf(topicId))
  )
    return 'all';
  return [...selection.reels].some((reelId) => tree.topicOf(reelId) === topicId)
    ? 'some'
    : 'none';
};

export const reelChecked = (
  selection: Selection,
  tree: Tree,
  reelId: string,
): boolean => {
  if (selection.reels.has(reelId)) return true;
  const topicId = tree.topicOf(reelId);
  return (
    topicId !== undefined && topicCheck(selection, tree, topicId) === 'all'
  );
};

/** Checks the whole catalog, or clears it with everything inside. */
export const toggleCatalog = (
  selection: Selection,
  tree: Tree,
  catalogId: string,
): Selection => {
  const next = copy(selection);
  if (catalogCheck(selection, tree, catalogId) === 'all') {
    next.catalogs.delete(catalogId);
    return next;
  }
  next.catalogs.add(catalogId);
  for (const topicId of tree.topicsOf(catalogId)) {
    next.topics.delete(topicId);
    for (const reelId of [...next.reels])
      if (tree.topicOf(reelId) === topicId) next.reels.delete(reelId);
  }
  return next;
};

/** Checking a lesson drops its reel picks (it covers them); unchecking one that came from its catalog splits the catalog into the sibling lessons. */
export const toggleTopic = (
  selection: Selection,
  tree: Tree,
  topicId: string,
): Selection => {
  const next = copy(selection);
  if (topicCheck(selection, tree, topicId) === 'all') {
    next.topics.delete(topicId);
    const catalogId = tree.catalogOf(topicId);
    if (next.catalogs.delete(catalogId))
      for (const sibling of tree.topicsOf(catalogId))
        if (sibling !== topicId) next.topics.add(sibling);
    return next;
  }
  next.topics.add(topicId);
  for (const reelId of [...next.reels])
    if (tree.topicOf(reelId) === topicId) next.reels.delete(reelId);
  return next;
};

/** Unchecking a reel covered by its lesson (or catalog) splits that pick into siblings. */
export const toggleReel = (
  selection: Selection,
  tree: Tree,
  reelId: string,
): Selection => {
  const next = copy(selection);
  if (!reelChecked(selection, tree, reelId)) {
    next.reels.add(reelId);
    return next;
  }
  if (next.reels.delete(reelId)) return next;

  const topicId = tree.topicOf(reelId);
  if (topicId === undefined) return next;
  const catalogId = tree.catalogOf(topicId);
  if (next.catalogs.delete(catalogId))
    for (const sibling of tree.topicsOf(catalogId))
      if (sibling !== topicId) next.topics.add(sibling);
  next.topics.delete(topicId);
  for (const sibling of tree.reelsOf(topicId))
    if (sibling !== reelId) next.reels.add(sibling);
  return next;
};
