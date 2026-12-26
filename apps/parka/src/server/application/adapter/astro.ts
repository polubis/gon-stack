import type { APIContext, APIRoute } from 'astro';
import { BadRequest } from '../core/error-handling';

type ProcedureResponse = { code: number };
type RedirectResponse = ProcedureResponse & { location: string };

type FileResponse = ProcedureResponse & {
  file: { name: string; type: string; body: Uint8Array<ArrayBuffer> };
};

// Responses may carry session cookies: never let a CDN or proxy keep them.
const NO_STORE = 'private, no-store';

const isRedirectResponse = (
  response: ProcedureResponse,
): response is RedirectResponse => {
  return (
    response.code >= 300 &&
    response.code < 400 &&
    'location' in response &&
    typeof response.location === 'string'
  );
};

const isFileResponse = (
  response: ProcedureResponse,
): response is FileResponse => response.code === 200 && 'file' in response;

export const astroAdapter =
  <TResponse extends ProcedureResponse>(
    procedure: (
      readInput: () => Promise<unknown>,
      context: APIContext,
    ) => Promise<TResponse>,
  ): APIRoute =>
  async (context: APIContext) => {
    const url = new URL(context.request.url);
    const search = Object.fromEntries(url.searchParams.entries());
    const payload = context.params;

    // Lazy: the body is read only when the procedure asks, i.e. after auth.
    const input = async () => ({
      ...(await readBody(context.request)),
      ...search,
      ...payload,
    });

    const response = await procedure(input, context);

    if (isRedirectResponse(response)) {
      return new Response(null, {
        status: response.code,
        headers: { Location: response.location, 'Cache-Control': NO_STORE },
      });
    }

    if (isFileResponse(response)) {
      const { name, type, body } = response.file;
      return new Response(body, {
        status: response.code,
        headers: {
          'Content-Type': type,
          'Content-Disposition': `attachment; filename="${name}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': NO_STORE,
        },
      });
    }

    return new Response(JSON.stringify(response), {
      status: response.code,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': NO_STORE,
      },
    });
  };

const readBody = async (request: Request): Promise<Record<string, unknown>> => {
  if (request.method === 'GET' || request.method === 'HEAD') {
    return {};
  }

  const contentType = request.headers.get('content-type') ?? '';

  try {
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const result: Record<string, unknown> = {};
      form.forEach((value, key) => {
        result[key] = value;
      });
      return result;
    }

    if (contentType.includes('application/json')) {
      const raw = await request.text();
      if (!raw) return {};

      const parsed: unknown = JSON.parse(raw);

      return isRecord(parsed) ? parsed : {};
    }
  } catch (error) {
    throw new BadRequest(error, 'Malformed request body');
  }

  return {};
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};
