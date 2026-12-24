import { describe, expect, it } from 'vitest';
import type { CatalogId, Tag, TagId, Topic, TopicId } from '../domain/models';
import { knowledgeStats } from '../domain/stats';

const tags: Tag[] = [
  { id: 'g-1' as TagId, name: 'Gramatyka' },
  { id: 'g-2' as TagId, name: 'Słówka' },
];

const topic = (id: string, over: Partial<Topic> = {}): Topic => ({
  id: id as TopicId,
  catalogId: 'k-a' as CatalogId,
  title: id,
  description: '',
  position: 0,
  studyDay: null,
  inBacklog: true,
  tagIds: [],
  reelCount: 4,
  doneCount: 0,
  createdAt: '2026-10-05T10:00:00.000Z',
  ...over,
});

const stats = (topics: Topic[]) =>
  knowledgeStats({ topics, tags, today: '2026-10-20' });

describe('knowledge statistics', () => {
  it('splits topics into done, started and untouched', () => {
    const result = stats([
      topic('a', { doneCount: 4 }),
      topic('b', { doneCount: 1 }),
      topic('c'),
      topic('d', { reelCount: 0 }),
    ]);

    expect([result.done, result.started, result.untouched]).toEqual([1, 1, 2]);
  });

  it('counts reels and reels per topic', () => {
    const result = stats([topic('a'), topic('b', { reelCount: 2 })]);

    expect(result).toMatchObject({ reels: 6, perTopic: 3 });
  });

  it('gives an empty catalog zeros', () => {
    expect(stats([])).toMatchObject({ topics: 0, perTopic: 0, byTag: [] });
  });

  it('ranks tags by topics, dropping unused ones', () => {
    const result = stats([
      topic('a', { tagIds: ['g-2' as TagId] }),
      topic('b', { tagIds: ['g-2' as TagId, 'g-1' as TagId] }),
    ]);

    expect(result.byTag.map((t) => [t.name, t.count])).toEqual([
      ['Słówka', 2],
      ['Gramatyka', 1],
    ]);
  });

  it('splits planned topics from the backlog', () => {
    const result = stats([
      topic('a', { studyDay: '2026-10-21', inBacklog: false }),
      topic('b'),
    ]);

    expect([result.planned, result.backlog]).toEqual([1, 1]);
  });

  it('charts topics added in the last six months with the finished ones', () => {
    const result = stats([
      topic('a', { createdAt: '2026-10-02T00:00:00.000Z', doneCount: 4 }),
      topic('b', { createdAt: '2026-10-09T00:00:00.000Z' }),
      topic('c', { createdAt: '2026-05-09T00:00:00.000Z' }),
      topic('old', { createdAt: '2025-01-09T00:00:00.000Z' }),
    ]);

    expect(result.buckets.map((b) => b.key)).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
    ]);
    expect(result.buckets[5]).toMatchObject({ total: 2, done: 1 });
    expect(result.buckets[0]).toMatchObject({ total: 1, done: 0 });
  });

  it('crosses the year when charting', () => {
    const result = knowledgeStats({
      topics: [],
      tags,
      today: '2026-02-10',
    });

    expect(result.buckets.map((b) => b.key)).toEqual([
      '2025-09',
      '2025-10',
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
  });
});
