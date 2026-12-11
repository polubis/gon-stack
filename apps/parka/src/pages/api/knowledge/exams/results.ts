import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { saveKnowledgeExamResult } from '@/server/application/procedures/save-knowledge-exam-result';

export const prerender = false;

/** Public: saved to the account of a signed-in caller, else to the device session. */
export const POST: APIRoute = astroAdapter(saveKnowledgeExamResult);
