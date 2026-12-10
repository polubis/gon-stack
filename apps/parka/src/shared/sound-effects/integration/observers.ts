import { DATA_DOMAINS } from '@schemas/data-changes';
import { watchDataChanges } from '@/shared/data-sync/integration/data-sync';
import { classifyWrite } from '../domain/classify';
import type { SoundKind } from '../domain/models';
import { rememberWritten } from './written';

const urlOf = (input: RequestInfo | URL): URL =>
  new URL(
    input instanceof Request ? input.url : String(input),
    window.location.origin,
  );

/** Remembers `data.id` of a write response, when it carries one. */
const rememberId = async (response: Response): Promise<void> => {
  try {
    const body: unknown = await response.json();
    const id = (body as { data?: { id?: unknown } } | null)?.data?.id;
    if (typeof id === 'string') rememberWritten(id);
  } catch {
    // Not JSON: nothing to remember.
  }
};

/**
 * Wraps `fetch` so every successful same-origin write to a data API reports
 * its kind. Features never know: no call sites, no events to emit.
 */
export const observeWrites = (
  onKind: (kind: SoundKind) => void,
): (() => void) => {
  const original = window.fetch;
  window.fetch = async (input, init) => {
    const response = await original(input, init);
    if (response.ok) {
      const method =
        init?.method ?? (input instanceof Request ? input.method : 'GET');
      const url = urlOf(input);
      const kind =
        url.origin === window.location.origin
          ? classifyWrite(method, url.pathname)
          : null;
      if (kind) {
        // Before the caller sees the response, so a list mounting next knows the id.
        if (kind !== 'delete') await rememberId(response.clone());
        onKind(kind);
      }
    }
    return response;
  };
  return () => {
    window.fetch = original;
  };
};

/** Reports `external` whenever the assistant (MCP) changed data of this user. */
export const observeExternal = (
  onKind: (kind: SoundKind) => void,
): (() => void) => {
  const stops = DATA_DOMAINS.map((domain) =>
    watchDataChanges(domain, (origin) => {
      // Catch-up reloads (app reopened, tab resumed) are not new changes.
      if (origin === 'notice') onKind('external');
    }),
  );
  return () => stops.forEach((stop) => stop());
};
