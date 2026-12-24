import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { readKnowledgeShareRating } from '@/server/application/procedures/read-knowledge-share-rating';
import { setKnowledgeShareRating } from '@/server/application/procedures/set-knowledge-share-rating';

export const prerender = false;

/** Public: the caller's ratings of shared reels, of the account or of the device session. */
export const POST: APIRoute = astroAdapter(readKnowledgeShareRating);
export const PUT: APIRoute = astroAdapter(setKnowledgeShareRating);
