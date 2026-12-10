import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { openKnowledgeShare } from '@/server/application/procedures/open-knowledge-share';

export const prerender = false;

/** Public, no session: the only way into a shared tree. */
export const POST: APIRoute = astroAdapter(openKnowledgeShare);
