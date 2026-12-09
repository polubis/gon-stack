import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { updateTimeTemplate } from '@/server/application/procedures/update-time-template';
import { deleteTimeTemplate } from '@/server/application/procedures/delete-time-template';

export const prerender = false;

export const PUT: APIRoute = astroAdapter(updateTimeTemplate);
export const DELETE: APIRoute = astroAdapter(deleteTimeTemplate);
