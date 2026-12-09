import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { createTimeTemplate } from '@/server/application/procedures/create-time-template';

export const prerender = false;

export const POST: APIRoute = astroAdapter(createTimeTemplate);
