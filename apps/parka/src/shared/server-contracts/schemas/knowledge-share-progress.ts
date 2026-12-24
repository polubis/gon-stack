import z from 'zod';
import { EXAM_SESSION_PATTERN } from './knowledge-exams';
import { errorOut } from './general';

const savedTo = () => z.enum(['account', 'device']);

/** Which shared reels the caller finished: signed in = the account, else the device session. */
export const readShareProgressSchema = () =>
  z.object({
    in: z.object({
      reelIds: z.array(z.uuid()).max(5000),
      session: z.string().regex(EXAM_SESSION_PATTERN),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: z.object({ done: z.array(z.string()), savedTo: savedTo() }),
      }),
      errorOut(),
    ]),
  });

/** Marks a shared reel finished (or not); repeating it is safe. */
export const setShareProgressSchema = () =>
  z.object({
    in: z.object({
      reelId: z.uuid(),
      done: z.boolean(),
      session: z.string().regex(EXAM_SESSION_PATTERN),
      slug: z.string().trim().min(1).max(80),
      password: z.string().max(200).optional(),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: z.object({ savedTo: savedTo() }),
      }),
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
