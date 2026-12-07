import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { getFinance } from '@/server/application/procedures/get-finance';

export const prerender = false;

export const GET: APIRoute = astroAdapter(getFinance);
