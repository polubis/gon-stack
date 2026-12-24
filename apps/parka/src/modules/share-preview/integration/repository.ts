import type { z } from 'zod';
import type {
  readShareProgressSchema,
  setShareProgressSchema,
} from '@schemas/knowledge-share-progress';
import type { openKnowledgeShareSchema } from '@schemas/knowledge-shares';
import { deviceSessionId } from '@/modules/knowledge/integration/exams';
import { API_ROUTER } from '@/shared/router/routes';
import type { OpenResult } from '../domain/models';
import type { SavedTo } from '../domain/progress';

type Out = z.infer<ReturnType<typeof openKnowledgeShareSchema>>['out'];
type ReadProgressOut = z.infer<
  ReturnType<typeof readShareProgressSchema>
>['out'];
type SetProgressOut = z.infer<ReturnType<typeof setShareProgressSchema>>['out'];

/** A refusal of the progress API; `status` picks the message shown. */
export class ProgressRefused extends Error {
  constructor(readonly status: number) {
    super(`Progress request refused (${status})`);
  }
}

/**
 * The only read of a shared tree: anonymous, client-side, no cookies needed.
 * A successful call counts as one view, so callers must not repeat it needlessly.
 */
export const openShare = async (
  slug: string,
  password?: string,
  signal?: AbortSignal,
): Promise<OpenResult> => {
  const response = await fetch(API_ROUTER.shareOpen(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ slug, ...(password ? { password } : {}) }),
    credentials: 'omit',
    signal,
  });
  const body = (await response.json()) as Out;
  switch (body.code) {
    case 200:
      return { kind: 'ok', tree: body.data };
    case 401:
      if (body.type === 'password-required')
        return { kind: 'password-required' };
      break;
    case 403:
      return { kind: 'wrong-password' };
    case 404:
      return { kind: 'not-found' };
    case 410:
      return { kind: 'gone', reason: body.reason };
    case 429:
      if (body.type === 'locked')
        return { kind: 'locked', retryAfter: body.retryAfter };
      break;
  }
  throw new Error('message' in body ? body.message : 'Request failed');
};

/** Cookies go along (same origin): a signed-in visitor is answered for the account. */
const send = async <T>(method: 'POST' | 'PUT', body: object): Promise<T> => {
  const response = await fetch(API_ROUTER.shareProgress(), {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ ...body, session: deviceSessionId() }),
  });
  return (await response.json()) as T;
};

export const readProgress = async (
  reelIds: string[],
): Promise<{ done: string[]; savedTo: SavedTo }> => {
  const out = await send<ReadProgressOut>('POST', { reelIds });
  if (out.code !== 200) throw new ProgressRefused(out.code);
  return out.data;
};

export const saveProgress = async (mark: {
  reelId: string;
  done: boolean;
  slug: string;
  password?: string;
}): Promise<SavedTo> => {
  const out = await send<SetProgressOut>('PUT', mark);
  if (out.code !== 200) throw new ProgressRefused(out.code);
  return out.data.savedTo;
};
