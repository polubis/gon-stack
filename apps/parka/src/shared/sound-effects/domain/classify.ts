import {
  DATA_API_PREFIXES,
  SILENT_API_PATHS,
} from '../configuration/constraints';
import type { SoundKind } from './models';

const under = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`);

/** Sound kind of a finished write request, or null when it is not an element change. */
export const classifyWrite = (
  method: string,
  pathname: string,
): Exclude<SoundKind, 'external'> | null => {
  const path = pathname.replace(/\/+$/, '');
  if (!DATA_API_PREFIXES.some((p) => under(path, p))) return null;
  if (SILENT_API_PATHS.some((p) => under(path, p))) return null;
  switch (method.toUpperCase()) {
    case 'POST':
      return 'create';
    case 'PUT':
    case 'PATCH':
      return 'edit';
    case 'DELETE':
      return 'delete';
    default:
      return null;
  }
};
