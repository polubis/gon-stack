import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { requestPasswordReset } from '@/server/application/procedures/request-password-reset';

export const prerender = false;

export const POST: APIRoute = astroAdapter(requestPasswordReset);
