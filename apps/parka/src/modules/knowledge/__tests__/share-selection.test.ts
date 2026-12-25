import { describe, expect, it } from 'vitest';
import {
  catalogCheck,
  countSelected,
  EMPTY_SELECTION,
  reelChecked,
  toggleCatalog,
  toggleReel,
  toggleTopic,
  topicCheck,
  type Selection,
  type Tree,
} from '../domain/share-selection';

/** c1 { t1 { r1 r2 }, t2 { r3 } }, c2 { t3 { } } */
const STRUCTURE = {
  c1: { t1: ['r1', 'r2'], t2: ['r3'] },
  c2: { t3: [] as string[] },
};

const tree: Tree = {
  topicsOf: (c) => Object.keys(STRUCTURE[c as keyof typeof STRUCTURE] ?? {}),
  catalogOf: (t) =>
    Object.entries(STRUCTURE).find(([, topics]) => t in topics)?.[0] ?? '',
  reelsOf: (t) =>
    Object.values(STRUCTURE).flatMap(
      (topics: Partial<Record<string, string[]>>) => topics[t] ?? [],
    ),
  topicOf: (r) =>
    Object.values(STRUCTURE)
      .flatMap((topics) => Object.entries(topics))
      .find(([, reels]) => reels.includes(r))?.[0],
};

const pick = (
  parts: Partial<Record<keyof Selection, string[]>>,
): Selection => ({
  catalogs: new Set(parts.catalogs),
  topics: new Set(parts.topics),
  reels: new Set(parts.reels),
});

const ids = (s: Selection) => ({
  catalogs: [...s.catalogs].sort(),
  topics: [...s.topics].sort(),
  reels: [...s.reels].sort(),
});

describe('access tree selection', () => {
  it('starts with nothing picked', () => {
    expect(countSelected(EMPTY_SELECTION)).toBe(0);
    expect(catalogCheck(EMPTY_SELECTION, tree, 'c1')).toBe('none');
    expect(topicCheck(EMPTY_SELECTION, tree, 't1')).toBe('none');
    expect(reelChecked(EMPTY_SELECTION, tree, 'r1')).toBe(false);
  });

  it('a picked catalog covers every lesson and reel under it', () => {
    const s = toggleCatalog(EMPTY_SELECTION, tree, 'c1');

    expect(ids(s)).toEqual({ catalogs: ['c1'], topics: [], reels: [] });
    expect(topicCheck(s, tree, 't2')).toBe('all');
    expect(reelChecked(s, tree, 'r3')).toBe(true);
    expect(catalogCheck(s, tree, 'c2')).toBe('none');
  });

  it('picking a catalog replaces the picks inside it', () => {
    const inside = pick({ topics: ['t1'], reels: ['r3'] });

    expect(ids(toggleCatalog(inside, tree, 'c1'))).toEqual({
      catalogs: ['c1'],
      topics: [],
      reels: [],
    });
  });

  it('a catalog with something picked inside is partial, and a click completes it', () => {
    const some = pick({ reels: ['r3'] });

    expect(catalogCheck(some, tree, 'c1')).toBe('some');
    expect(topicCheck(some, tree, 't2')).toBe('some');
    expect(ids(toggleCatalog(some, tree, 'c1')).catalogs).toEqual(['c1']);
  });

  it('unchecking a picked catalog clears it', () => {
    const none = toggleCatalog(pick({ catalogs: ['c1'] }), tree, 'c1');

    expect(countSelected(none)).toBe(0);
  });

  it('picking a lesson covers its reels and drops their separate picks', () => {
    const s = toggleTopic(pick({ reels: ['r1'] }), tree, 't1');

    expect(ids(s)).toEqual({ catalogs: [], topics: ['t1'], reels: [] });
    expect(reelChecked(s, tree, 'r2')).toBe(true);
    expect(reelChecked(s, tree, 'r3')).toBe(false);
  });

  it('unchecking a lesson of a picked catalog splits the catalog into the other lessons', () => {
    const s = toggleTopic(pick({ catalogs: ['c1'] }), tree, 't1');

    expect(ids(s)).toEqual({ catalogs: [], topics: ['t2'], reels: [] });
    expect(topicCheck(s, tree, 't1')).toBe('none');
  });

  it('unchecking a lesson picked on its own just removes it', () => {
    const s = toggleTopic(pick({ topics: ['t1', 't2'] }), tree, 't1');

    expect(ids(s)).toEqual({ catalogs: [], topics: ['t2'], reels: [] });
  });

  it('picks a single reel without touching its siblings', () => {
    const s = toggleReel(EMPTY_SELECTION, tree, 'r2');

    expect(ids(s)).toEqual({ catalogs: [], topics: [], reels: ['r2'] });
    expect(reelChecked(s, tree, 'r1')).toBe(false);
    expect(topicCheck(s, tree, 't1')).toBe('some');
  });

  it('unchecking a reel of a picked lesson splits the lesson into its other reels', () => {
    const s = toggleReel(pick({ topics: ['t1'] }), tree, 'r1');

    expect(ids(s)).toEqual({ catalogs: [], topics: [], reels: ['r2'] });
  });

  it('unchecking a reel of a picked catalog splits the catalog down to reels', () => {
    const s = toggleReel(pick({ catalogs: ['c1'] }), tree, 'r1');

    expect(ids(s)).toEqual({ catalogs: [], topics: ['t2'], reels: ['r2'] });
    expect(reelChecked(s, tree, 'r1')).toBe(false);
    expect(reelChecked(s, tree, 'r2')).toBe(true);
    expect(reelChecked(s, tree, 'r3')).toBe(true);
  });

  it('never changes the selection it is given', () => {
    const before = pick({ catalogs: ['c1'] });
    toggleTopic(before, tree, 't1');
    toggleReel(before, tree, 'r1');
    toggleCatalog(before, tree, 'c1');

    expect(ids(before)).toEqual({ catalogs: ['c1'], topics: [], reels: [] });
  });
});
