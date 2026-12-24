import z from 'zod';
import { EXAM_SESSION_PATTERN } from './knowledge-exams';
import { errorOut } from './general';

export const RATING_CATEGORIES = [
  'perfect',
  'good',
  'decent',
  'bad',
  'ugly',
] as const;

const category = () => z.enum(RATING_CATEGORIES);

/** The caller's ratings of shared reels: the account when signed in, else the device session. */
export const readShareRatingSchema = () =>
  z.object({
    in: z.object({
      reelIds: z.array(z.uuid()).max(5000),
      session: z.string().regex(EXAM_SESSION_PATTERN),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: z.object({ ratings: z.record(z.string(), category()) }),
      }),
      errorOut(),
    ]),
  });

/** Rates a shared reel, or changes the caller's rating of it. */
export const setShareRatingSchema = () =>
  z.object({
    in: z.object({
      reelId: z.uuid(),
      category: category(),
      session: z.string().regex(EXAM_SESSION_PATTERN),
      slug: z.string().trim().min(1).max(80),
      password: z.string().max(200).optional(),
    }),
    out: z.union([
      z.object({ code: z.literal(200), data: z.object({}) }),
      z.object({
        code: z.literal(401),
        type: z.literal('password-required'),
        message: z.string(),
      }),
      z.object({
        code: z.literal(403),
        type: z.literal('wrong-password'),
        message: z.string(),
      }),
      z.object({
        code: z.literal(404),
        type: z.literal('not-found'),
        message: z.string(),
      }),
      z.object({
        code: z.literal(409),
        type: z.literal('conflict'),
        message: z.string(),
      }),
      z.object({
        code: z.literal(410),
        type: z.literal('gone'),
        message: z.string(),
      }),
      z.object({
        code: z.literal(429),
        type: z.literal('locked'),
        retryAfter: z.number().int().min(1),
        message: z.string(),
      }),
      errorOut(),
    ]),
  });
