import z from 'zod';
import { errorOut } from './general';

/** Random device id (24 bytes as hex) the browser makes once; no personal data. */
export const EXAM_SESSION_PATTERN = /^[0-9a-f]{48}$/;

const examTarget = () =>
  z.object({
    reelId: z.uuid(),
    /** Position of the exam among the `exam` blocks of the reel, from 0. */
    exam: z.number().int().min(0).max(49),
    session: z.string().regex(EXAM_SESSION_PATTERN),
    /** Address of the share link the reel is read through; none for an own reel. */
    slug: z.string().trim().min(1).max(80).optional(),
    password: z.string().max(200).optional(),
  });

const attemptsState = () =>
  z.object({
    attemptsUsed: z.number().int().min(0),
    maxAttempts: z.number().int().min(1).max(10),
  });

/** Same answers the share open endpoint gives for a link that cannot be used. */
const accessErrors = () =>
  z.union([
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
  ]);

/** Attempts used so far and the best result: signed in = the account, else the device session. */
export const knowledgeExamAttemptsSchema = () =>
  z.object({
    in: examTarget(),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: attemptsState().extend({
          best: z
            .object({
              score: z.number().int().min(0),
              total: z.number().int().min(1),
            })
            .nullable(),
        }),
      }),
      accessErrors(),
    ]),
  });

/** Saves one finished attempt; the attempt number is counted on the server. */
export const saveKnowledgeExamResultSchema = () =>
  z.object({
    in: examTarget()
      .extend({
        score: z.number().int().min(0).max(100),
        total: z.number().int().min(1).max(100),
        durationMs: z
          .number()
          .int()
          .min(0)
          .max(4 * 60 * 60 * 1000),
        timedOut: z.boolean().default(false),
      })
      .refine((v) => v.score <= v.total, {
        message: 'Score cannot be above the total',
        path: ['score'],
      }),
    out: z.union([
      z.object({
        code: z.literal(201),
        data: attemptsState().extend({
          attempt: z.number().int().min(1).max(10),
          /** `account` when signed in, else `device` (the session id). */
          savedTo: z.enum(['account', 'device']),
        }),
      }),
      z.object({
        code: z.literal(409),
        type: z.literal('attempts-exhausted'),
        message: z.string(),
      }),
      accessErrors(),
    ]),
  });
