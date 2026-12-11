import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { readKnowledgeExamAttempts } from '@/server/application/procedures/read-knowledge-exam-attempts';

export const prerender = false;

/** Public: the account of a signed-in caller, else the device session it sends. */
export const POST: APIRoute = astroAdapter(readKnowledgeExamAttempts);
