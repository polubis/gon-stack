import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { readKnowledgeShareProgress } from '@/server/application/procedures/read-knowledge-share-progress';
import { setKnowledgeShareProgress } from '@/server/application/procedures/set-knowledge-share-progress';

export const prerender = false;

/** Public: finished reels of a share link, of the account or of the device session. */
export const POST: APIRoute = astroAdapter(readKnowledgeShareProgress);
export const PUT: APIRoute = astroAdapter(setKnowledgeShareProgress);
