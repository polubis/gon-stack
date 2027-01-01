import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { resetPassword } from '@/server/application/procedures/reset-password';

export const prerender = false;

export const POST: APIRoute = astroAdapter(resetPassword);
