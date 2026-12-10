import type { z } from 'zod';
import type {
  createKnowledgeShareSchema,
  deleteKnowledgeShareSchema,
  listKnowledgeSharesSchema,
  updateKnowledgeShareSchema,
} from '@schemas/knowledge-shares';
import { API_ROUTER } from '@/shared/router/routes';
import type { CatalogId, ReelId, TopicId } from '../domain/models';
import type { Share, ShareInput } from '../domain/shares';

type Out<T extends () => z.ZodType<{ out: unknown }>> = z.infer<
  ReturnType<T>
>['out'];

/** Carries the server `type` so the caller can tell "address taken" from the rest. */
export class ShareRequestError extends Error {
  constructor(
    message: string,
    readonly type: string,
  ) {
    super(message);
  }
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

const fail = (body: { message?: string; type?: string }): never => {
  throw new ShareRequestError(
    body.message ?? 'Request failed',
    body.type ?? 'unknown',
  );
};

type Dto = Extract<
  Out<typeof listKnowledgeSharesSchema>,
  { code: 200 }
>['data']['shares'][number];

const toShare = (dto: Dto): Share => ({
  ...dto,
  catalogIds: dto.catalogIds as CatalogId[],
  topicIds: dto.topicIds as TopicId[],
  reelIds: dto.reelIds as ReelId[],
  reelTopics: dto.reelTopics as Record<string, TopicId>,
});

export const fetchShares = async (): Promise<Share[]> => {
  const response = await fetch(API_ROUTER.knowledgeShares(), {
    headers: { Accept: 'application/json' },
  });
  const body = (await response.json()) as Out<typeof listKnowledgeSharesSchema>;
  return body.code === 200 ? body.data.shares.map(toShare) : fail(body);
};

const payload = (input: ShareInput) => ({
  name: input.name,
  slug: input.slug,
  password: input.password,
  expiresAt: input.expiresAt,
  maxViews: input.maxViews,
  resetViews: input.resetViews,
  catalogIds: input.catalogIds,
  topicIds: input.topicIds,
  reelIds: input.reelIds,
});

export const postShare = async (input: ShareInput): Promise<Share> => {
  const response = await fetch(API_ROUTER.knowledgeShares(), {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload(input)),
  });
  const body = (await response.json()) as Out<
    typeof createKnowledgeShareSchema
  >;
  return body.code === 201 ? toShare(body.data) : fail(body);
};

export const putShare = async (
  id: string,
  input: ShareInput,
): Promise<Share> => {
  const response = await fetch(API_ROUTER.knowledgeShareById(id), {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload(input)),
  });
  const body = (await response.json()) as Out<
    typeof updateKnowledgeShareSchema
  >;
  return body.code === 200 ? toShare(body.data) : fail(body);
};

export const removeShare = async (id: string): Promise<void> => {
  const response = await fetch(API_ROUTER.knowledgeShareById(id), {
    method: 'DELETE',
    headers: JSON_HEADERS,
  });
  const body = (await response.json()) as Out<
    typeof deleteKnowledgeShareSchema
  >;
  if (body.code !== 200) fail(body);
};
