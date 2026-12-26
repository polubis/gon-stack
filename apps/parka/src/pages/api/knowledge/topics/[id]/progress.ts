import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { completeKnowledgeProgress } from '@/server/application/procedures/complete-knowledge-progress';
import { resetKnowledgeProgress } from '@/server/application/procedures/reset-knowledge-progress';

export const prerender = false;

export const PUT: APIRoute = astroAdapter(completeKnowledgeProgress);
export const DELETE: APIRoute = astroAdapter(resetKnowledgeProgress);
