import { SHARE_SLUG_PATTERN } from '@schemas/knowledge-shares';
import { APP_ROUTER } from '@/shared/router/routes';

/**
 * Address of a link: the path segment after `/share/` (the page also answers
 * on `/share/?s=<slug>`). `null` when there is none or it cannot be a slug.
 */
export const slugFromLocation = (
  pathname: string,
  search: string,
): string | null => {
  const base = APP_ROUTER.share();
  const fromPath = pathname.startsWith(base)
    ? pathname.slice(base.length).split('/')[0]
    : '';
  const raw = fromPath || new URLSearchParams(search).get('s') || '';
  let slug = raw;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return null;
  }
  slug = slug.trim().toLowerCase();
  return SHARE_SLUG_PATTERN.test(slug) ? slug : null;
};
