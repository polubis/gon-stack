import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { createKnowledgeShare } from '@/server/application/procedures/create-knowledge-share';
import { listKnowledgeShares } from '@/server/application/procedures/list-knowledge-shares';

export const prerender = false;

export const GET: APIRoute = astroAdapter(listKnowledgeShares);
export const POST: APIRoute = astroAdapter(createKnowledgeShare);
