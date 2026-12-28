import { describe, expect, expectTypeOf, it } from 'vitest';

import type { ScoreStats, Testimonial } from '../domain/models';
import { toScoreStats, toTestimonial } from '../integration/mappers';
import type { CommentDto } from '../integration/mappers';

const comment = (ownerProfile: Partial<CommentDto['ownerProfile']> = {}) =>
  ({
    content: 'Great mentor',
    ownerProfile: {
      displayName: 'Ada',
      bio: 'Frontend dev',
      avatar: { lg: { src: 'https://img.test/ada.png' } },
      ...ownerProfile,
    },
  }) satisfies CommentDto;

describe('Testimonial from a comment', () => {
  it('shows author name, position and opinion', () => {
    expect(toTestimonial(comment())).toMatchObject({
      content: 'Great mentor',
      name: 'Ada',
      position: 'Frontend dev',
    });
  });

  it('shows large avatar described by author name', () => {
    expect(toTestimonial(comment()).avatar).toEqual({
      url: 'https://img.test/ada.png',
      title: 'Ada',
      alt: 'Ada',
    });
  });

  it('shows author as anonymous without a name', () => {
    expect(toTestimonial(comment({ displayName: null })).name).toBe(
      'Anonymous',
    );
  });

  it('describes avatar generically without a name', () => {
    expect(toTestimonial(comment({ displayName: null })).avatar).toMatchObject({
      title: 'User avatar',
      alt: 'User avatar',
    });
  });

  it('skips avatar when author has none', () => {
    expect(toTestimonial(comment({ avatar: null })).avatar).toBeUndefined();
  });

  it('skips position when author has no bio', () => {
    expect(toTestimonial(comment({ bio: null })).position).toBeUndefined();
  });

  it('is typed as a testimonial built only from a whole comment', () => {
    expectTypeOf(toTestimonial).returns.toEqualTypeOf<Testimonial>();
    expectTypeOf(toTestimonial).parameter(0).toEqualTypeOf<CommentDto>();
    // @ts-expect-error author profile is required
    expectTypeOf<CommentDto>({ content: 'x' });
  });
});

describe('Score stats from a profile', () => {
  it('shows average, count and every grade', () => {
    expect(
      toScoreStats({
        scoreAverage: 4.8,
        scoreCount: 10,
        perfect: 8,
        good: 1,
        decent: 1,
        bad: 0,
        ugly: 0,
      }),
    ).toEqual({
      average: 4.8,
      count: 10,
      breakdown: { perfect: 8, good: 1, decent: 1, bad: 0, ugly: 0 },
    });
  });

  it('counts missing grades as zero', () => {
    expect(
      toScoreStats({ scoreAverage: 5, scoreCount: 2, perfect: 2 })?.breakdown,
    ).toEqual({ perfect: 2, good: 0, decent: 0, bad: 0, ugly: 0 });
  });

  it('hides stats when nobody rated yet', () => {
    expect(toScoreStats({})).toBeNull();
    expect(toScoreStats({ scoreAverage: 0, scoreCount: 0 })).toBeNull();
  });

  it('is typed as stats that may be absent', () => {
    expectTypeOf(toScoreStats).returns.toEqualTypeOf<ScoreStats | null>();
  });

  it('hides stats when average or count is missing', () => {
    expect(toScoreStats({ scoreAverage: 4 })).toBeNull();
    expect(toScoreStats({ scoreCount: 3 })).toBeNull();
  });
});
