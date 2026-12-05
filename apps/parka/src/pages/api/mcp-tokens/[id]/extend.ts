import type { APIRoute } from 'astro';
import { astroAdapter } from '@/server/application/adapter/astro';
import { extendMcpToken } from '@/server/application/procedures/extend-mcp-token';

export const prerender = false;

export const POST: APIRoute = astroAdapter(extendMcpToken);
