import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { exportExpensesPdf } from '@/server/application/procedures/export-expenses-pdf';

export const prerender = false;

export const GET: APIRoute = astroAdapter(exportExpensesPdf);
