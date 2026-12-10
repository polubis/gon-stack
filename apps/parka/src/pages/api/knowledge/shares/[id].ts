import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { deleteKnowledgeShare } from '@/server/application/procedures/delete-knowledge-share';
import { updateKnowledgeShare } from '@/server/application/procedures/update-knowledge-share';

export const prerender = false;

export const PUT: APIRoute = astroAdapter(updateKnowledgeShare);
export const DELETE: APIRoute = astroAdapter(deleteKnowledgeShare);
