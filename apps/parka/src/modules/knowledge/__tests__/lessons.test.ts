import { describe, expect, it } from 'vitest';
import {
  lessonOrder,
  neighbourLessons,
  reelTitle,
  resumeIndex,
} from '../domain/lessons';
import type { Catalog, Category, Reel, Topic } from '../domain/models';

const topic = (id: string, catalogId: string, position: number, reels = 2) =>
  ({
    id,
    catalogId,
    position,
    reelCount: reels,
  }) as unknown as Topic;
const catalog = (id: string, categoryId: string | null, position: number) =>
  ({ id, categoryId, position }) as unknown as Catalog;
const category = (id: string, position: number) =>
  ({ id, position }) as unknown as Category;

describe('lesson order', () => {
  it('goes by category, catalog and topic position and continues into the next catalog', () => {
    const order = lessonOrder(
      [topic('c', 'k2', 0), topic('b', 'k1', 1), topic('a', 'k1', 0)],
      [catalog('k1', 'g1', 0), catalog('k2', 'g1', 1)],
      [category('g1', 0)],
    );

    expect(order.map((t) => t.id)).toEqual(['a', 'b', 'c']);
    expect(neighbourLessons(order, 'b' as never).next?.id).toBe('c');
    expect(neighbourLessons(order, 'a' as never).prev).toBeNull();
  });

  it('skips lessons without reels', () => {
    const order = lessonOrder(
      [topic('a', 'k1', 0), topic('empty', 'k1', 1, 0), topic('b', 'k1', 2)],
      [catalog('k1', null, 0)],
      [],
    );

    expect(order.map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('keeps an empty lesson that is being viewed', () => {
    const order = lessonOrder(
      [topic('a', 'k1', 0), topic('empty', 'k1', 1, 0)],
      [catalog('k1', null, 0)],
      [],
      'empty' as never,
    );

    expect(order.map((t) => t.id)).toEqual(['a', 'empty']);
  });

  it('puts catalogs without a category after the categorised ones', () => {
    const order = lessonOrder(
      [topic('loose', 'k-none', 0), topic('filed', 'k1', 0)],
      [catalog('k-none', null, 0), catalog('k1', 'g1', 5)],
      [category('g1', 3)],
    );

    expect(order.map((t) => t.id)).toEqual(['filed', 'loose']);
  });

  it('orders categories by their own position, not by catalog position', () => {
    const order = lessonOrder(
      [topic('late', 'k1', 0), topic('early', 'k2', 0)],
      [catalog('k1', 'g-late', 0), catalog('k2', 'g-early', 9)],
      [category('g-late', 2), category('g-early', 1)],
    );

    expect(order.map((t) => t.id)).toEqual(['early', 'late']);
  });
});

describe('neighbour lessons', () => {
  const order = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as never[];

  it('has no next lesson after the last one', () => {
    expect(neighbourLessons(order, 'c' as never)).toMatchObject({
      prev: { id: 'b' },
      next: null,
    });
  });

  it('has no neighbours for a lesson that is not in the order', () => {
    expect(neighbourLessons(order, 'zzz' as never)).toEqual({
      prev: null,
      next: null,
    });
  });
});

describe('resume', () => {
  const reels = (...done: boolean[]) =>
    done.map((d) => ({ done: d }) as unknown as Reel);

  it('starts at the first reel not done', () => {
    expect(resumeIndex(reels(true, true, false, false))).toBe(2);
  });

  it('starts over when everything is done', () => {
    expect(resumeIndex(reels(true, true))).toBe(0);
  });

  it('starts at the first reel of a lesson with no reels', () => {
    expect(resumeIndex(reels())).toBe(0);
  });

  it('stops at the first gap even when later reels are done', () => {
    expect(resumeIndex(reels(true, false, true))).toBe(1);
  });
});

describe('reel title', () => {
  it.each([
    ['# Run out of', 'Run out of'],
    ['- **Bold** item', 'Bold item'],
    ['> quoted `code`', 'quoted code'],
    ['1. numbered', 'numbered'],
    ['[link text](https://example.com)', 'link text'],
    ['![alt text](img.png)', 'alt text'],
  ])('strips markdown marks from "%s"', (body, title) => {
    expect(reelTitle(body)).toBe(title);
  });

  it('takes the first non-empty line', () => {
    expect(reelTitle('\n\n## Heading\nsecond line')).toBe('Heading');
  });

  it('falls back to a placeholder for an empty body', () => {
    expect(reelTitle('  \n ')).toBe('Bez tytułu');
  });
});
