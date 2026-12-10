import z from 'zod';
import { conflictOut, errorOut, notFoundOut } from './general';

const id = () => z.uuid();

/** Address of a link: `/share/<slug>`. Lower case, 3-60 characters. */
export const SHARE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;
export const SHARE_PASSWORD_MIN = 8;
/** bcrypt reads 72 bytes and silently drops the rest: refuse longer ones. */
export const SHARE_PASSWORD_MAX_BYTES = 72;
export const SHARE_MAX_VIEWS = 1_000_000;
export const SHARE_MAX_ITEMS = 500;
export const SHARE_MAX_LINKS = 30;

const byteLength = (value: string) => new TextEncoder().encode(value).length;

const slug = () =>
  z
    .string()
    .trim()
    .toLowerCase()
    .regex(SHARE_SLUG_PATTERN, 'Address: 3-60 letters, digits or dashes');

/** What a save does with the password; `set` carries the new one. */
export const shareSecret = () =>
  z.discriminatedUnion('action', [
    z.object({ action: z.literal('keep') }),
    z.object({ action: z.literal('clear') }),
    z.object({
      action: z.literal('set'),
      value: z
        .string()
        .min(SHARE_PASSWORD_MIN, `Password: at least ${SHARE_PASSWORD_MIN}`)
        .refine((v) => byteLength(v) <= SHARE_PASSWORD_MAX_BYTES, {
          message: `Password: at most ${SHARE_PASSWORD_MAX_BYTES} bytes`,
        }),
    }),
  ]);

/** A link of the owner. The password itself is never returned. */
export const knowledgeShare = () =>
  z.object({
    id: id(),
    slug: slug(),
    name: z.string().trim().min(1).max(80),
    hasPassword: z.boolean(),
    expiresAt: z.string().nullable(),
    maxViews: z.number().int().min(1).max(SHARE_MAX_VIEWS).nullable(),
    viewCount: z.number().int().min(0),
    createdAt: z.string(),
    catalogIds: z.array(id()),
    topicIds: z.array(id()),
    reelIds: z.array(id()),
    /** Lesson of every picked reel, so the tree can tell where a reel sits. */
    reelTopics: z.record(id(), id()),
  });

const shareInput = () =>
  z
    .object({
      name: z.string().trim().min(1).max(80),
      /** Left out or empty: the server picks a random address. */
      slug: z
        .union([z.literal(''), slug()])
        .optional()
        .transform((value) => value || undefined),
      password: shareSecret().default({ action: 'keep' }),
      expiresAt: z.iso.datetime({ offset: true }).nullable().default(null),
      maxViews: z
        .number()
        .int()
        .min(1)
        .max(SHARE_MAX_VIEWS)
        .nullable()
        .default(null),
      /** Starts the view counter again from zero. */
      resetViews: z.boolean().default(false),
      catalogIds: z.array(id()).max(SHARE_MAX_ITEMS).default([]),
      topicIds: z.array(id()).max(SHARE_MAX_ITEMS).default([]),
      reelIds: z.array(id()).max(SHARE_MAX_ITEMS).default([]),
    })
    .refine(
      (v) => v.catalogIds.length + v.topicIds.length + v.reelIds.length > 0,
      {
        message: 'Pick at least one catalog, lesson or reel',
        path: ['catalogIds'],
      },
    )
    .refine(
      (v) =>
        v.catalogIds.length + v.topicIds.length + v.reelIds.length <=
        SHARE_MAX_ITEMS,
      { message: `At most ${SHARE_MAX_ITEMS} items`, path: ['catalogIds'] },
    );

const writeErrors = z.union([errorOut(), notFoundOut()]);

export const listKnowledgeSharesSchema = () =>
  z.object({
    in: z.object({}),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: z.object({ shares: z.array(knowledgeShare()) }),
      }),
      errorOut(),
    ]),
  });

export const createKnowledgeShareSchema = () =>
  z.object({
    in: shareInput().refine((v) => v.password.action !== 'keep', {
      message: 'Password: choose set or clear',
      path: ['password'],
    }),
    out: z.union([
      z.object({ code: z.literal(201), data: knowledgeShare() }),
      conflictOut(),
      errorOut(),
    ]),
  });

export const updateKnowledgeShareSchema = () =>
  z.object({
    in: z.intersection(z.object({ id: id() }), shareInput()),
    out: z.union([
      z.object({ code: z.literal(200), data: knowledgeShare() }),
      conflictOut(),
      writeErrors,
    ]),
  });

export const deleteKnowledgeShareSchema = () =>
  z.object({
    in: z.object({ id: id() }),
    out: z.union([
      z.object({ code: z.literal(200), ok: z.literal(true) }),
      writeErrors,
    ]),
  });

/** What an anonymous visitor gets: the shared tree and nothing about the owner. */
export const sharedReel = () => z.object({ id: id(), body: z.string() });
export const sharedTopic = () =>
  z.object({
    id: id(),
    title: z.string(),
    description: z.string(),
    reels: z.array(sharedReel()),
  });
export const sharedCatalog = () =>
  z.object({
    id: id(),
    name: z.string(),
    description: z.string(),
    topics: z.array(sharedTopic()),
  });

export const openKnowledgeShareSchema = () =>
  z.object({
    in: z.object({
      slug: z.string().trim().min(1).max(80),
      password: z.string().max(200).optional(),
    }),
    out: z.union([
      z.object({
        code: z.literal(200),
        data: z.object({
          name: z.string(),
          expiresAt: z.string().nullable(),
          remainingViews: z.number().int().min(0).nullable(),
          catalogs: z.array(sharedCatalog()),
        }),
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
        reason: z.enum(['expired', 'exhausted']),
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
