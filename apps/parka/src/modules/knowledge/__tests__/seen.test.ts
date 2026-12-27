import { describe, expect, it } from 'vitest';
import { lessonNumbers } from '../domain/lessons';
import type { CatalogId, TopicId } from '../domain/models';
import { isNewLesson, visitSeen } from '../domain/seen';

const lesson = (id: string, reelCount: number) => ({ id, reelCount });

describe('new lessons', () => {
  it('takes everything as seen on the first visit', () => {
    const seen = visitSeen(null, [lesson('a', 2)]);

    expect(isNewLesson(seen, lesson('a', 2))).toBe(false);
  });

  it('marks a lesson added later and new reels of an old one', () => {
    const seen = visitSeen(visitSeen(null, [lesson('a', 2)]), [
      lesson('a', 3),
      lesson('b', 1),
    ]);

    expect(isNewLesson(seen, lesson('a', 3))).toBe(true);
    expect(isNewLesson(seen, lesson('b', 1))).toBe(true);
  });

  it('counts a reel again after one was removed', () => {
    const seen = visitSeen(visitSeen(null, [lesson('a', 2)]), [lesson('a', 1)]);

    expect(isNewLesson(seen, lesson('a', 2))).toBe(true);
  });

  it('marks the first lesson of a list seen empty', () => {
    const seen = visitSeen(visitSeen(null, []), [lesson('a', 1)]);

    expect(isNewLesson(seen, lesson('a', 1))).toBe(true);
  });

  it('starts over when the memory belongs to another account', () => {
    const seen = visitSeen({ other: 1 }, [lesson('a', 1)]);

    expect(isNewLesson(seen, lesson('a', 1))).toBe(false);
  });

  it('never marks an empty lesson', () => {
    expect(isNewLesson({}, lesson('a', 0))).toBe(false);
  });
});

describe('lesson numbers', () => {
  it('counts inside each catalog by position', () => {
    const topic = (id: string, catalogId: string, position: number) => ({
      id: id as TopicId,
      catalogId: catalogId as CatalogId,
      position,
      createdAt: '',
    });

    const numbers = lessonNumbers([
      topic('b', 'x', 5),
      topic('c', 'y', 0),
      topic('a', 'x', 1),
    ]);

    expect(Object.fromEntries(numbers)).toEqual({ a: 1, b: 2, c: 1 });
  });
});
