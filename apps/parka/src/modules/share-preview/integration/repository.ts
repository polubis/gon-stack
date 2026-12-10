import type { z } from 'zod';
import type { openKnowledgeShareSchema } from '@schemas/knowledge-shares';
import { API_ROUTER } from '@/shared/router/routes';
import type { OpenResult } from '../domain/models';

type Out = z.infer<ReturnType<typeof openKnowledgeShareSchema>>['out'];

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
