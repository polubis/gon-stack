type QueryValue = string | number | boolean | undefined | null;

type Query = Record<string, QueryValue>;

/** A literal path, or that same path with a `?query` suffix appended. */
type WithQuery<Path extends string> = Path | `${Path}?${string}`;

/** A literal base path with an id segment appended, trailing-slash terminated. */
type WithId<Base extends string> = `${Base}${string}/`;

const buildQuery = (query?: Query): string => {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  return params.toString();
};

/** Primitive: static route, no params. */
const route =
  <Path extends string>(path: Path) =>
  (): Path =>
    path;

/** Primitive: route with an optional query object appended as `?...`. */
const routeWithQuery =
  <Path extends string, Q extends Query = Query>(path: Path) =>
  (query?: Q): WithQuery<Path> => {
    const suffix = buildQuery(query);
    return (suffix ? `${path}?${suffix}` : path) as WithQuery<Path>;
  };

/** Primitive: route with a required query object appended as `?...`. */
const routeWithRequiredQuery =
  <Path extends string, Q extends Query>(path: Path) =>
  (query: Q): WithQuery<Path> => {
    const suffix = buildQuery(query);
    return (suffix ? `${path}?${suffix}` : path) as WithQuery<Path>;
  };

/** Primitive: route with a required id segment, e.g. `/api/expenses/e-1/`. */
const routeById =
  <Base extends string>(base: Base) =>
  (id: string): WithId<Base> =>
    `${base}${id}/` as WithId<Base>;

export type FinanceQuery = {
  month?: string;
  /** Period kind other than month: `day`, `week` or `year`. */
  range?: string;
  /** First day (`YYYY-MM-DD`) of the `range` period. */
  from?: string;
  /** Last day of a `custom` range. */
  to?: string;
};

export type TimeQuery = {
  /** Any day (`YYYY-MM-DD`) inside the viewed period. */
  date?: string;
};

export type TimeRangeQuery = {
  /** First day (`YYYY-MM-DD`) of the own range. */
  from?: string;
  /** Last day of the own range. */
  to?: string;
};

export type CategoryEditQuery = {
  id?: string;
};

export type ExpenseEditQuery = {
  id?: string;
  month?: string;
};

export type NewExpenseQuery = {
  type?: 'normal' | 'recurring';
  /** Id of a stored expense whose data pre-fills the new one. */
  duplicate?: string;
  month?: string;
};

/**
 * Page routes for the Parka MPA. Single source of truth for every
 * `<a href>`, `Astro.redirect()`, and server `location:` string. Each
 * builder is composed from the `route` / `routeWithQuery` / `routeById`
 * primitives above, which infer their literal return type from the path
 * given — no per-route type alias to hand-maintain.
 */
export const APP_ROUTER = {
  home: route('/'),
  dashboard: route('/app/dashboard/'),
  finance: routeWithQuery<'/app/', FinanceQuery>('/app/'),
  settings: route('/app/settings/'),
  categories: route('/app/categories/'),
  categoryNew: route('/app/categories/new/'),
  categoryEdit: routeWithQuery<'/app/categories/edit/', CategoryEditQuery>(
    '/app/categories/edit/',
  ),
  reports: route('/app/reports/'),
  time: routeWithQuery<'/app/time/', TimeQuery>('/app/time/'),
  timeWeek: routeWithQuery<'/app/time/week/', TimeQuery>('/app/time/week/'),
  timeMonth: routeWithQuery<'/app/time/month/', TimeQuery>('/app/time/month/'),
  timeYear: routeWithQuery<'/app/time/year/', TimeQuery>('/app/time/year/'),
  timeRange: routeWithQuery<'/app/time/range/', TimeRangeQuery>(
    '/app/time/range/',
  ),
  knowledge: route('/app/knowledge/'),
  notifications: route('/app/notifications/'),
  privacy: route('/app/privacy/'),
  privacyPolicy: route('/privacy-policy/'),
  aiInfo: route('/app/ai-info/'),
  dataExport: route('/app/data-export/'),
  accessTokens: route('/app/access-tokens/'),
  newExpense: routeWithQuery<'/app/expenses/new/', NewExpenseQuery>(
    '/app/expenses/new/',
  ),
  expenseEdit: routeWithQuery<'/app/expenses/edit/', ExpenseEditQuery>(
    '/app/expenses/edit/',
  ),
  /** Public preview of a shared knowledge tree; the address is `/share/<slug>/`. */
  share: route('/share/'),
  signIn: route('/sign-in/'),
  signUp: route('/sign-up/'),
  forgotPassword: route('/forgot-password/'),
  /** Opened from the recovery e-mail; the token travels in the URL fragment. */
  resetPassword: route('/reset-password/'),
};

export type PageRouteKey = keyof typeof APP_ROUTER;

/** Union of every literal URL the page route builders can produce. */
export type PageUrl = ReturnType<(typeof APP_ROUTER)[PageRouteKey]>;

/**
 * Backend API routes. Mirrors `src/pages/api/**`. Same builders are used
 * by client `fetch()` calls and by server `redirectTo` / `emailRedirectTo`
 * origin suffixes, so client and server can never drift.
 */
export const API_ROUTER = {
  finance: routeWithRequiredQuery<
    '/api/finance/',
    { kind: string; from: string; to?: string; tz?: string }
  >('/api/finance/'),
  expenses: routeWithQuery<'/api/expenses/', { tz?: string }>('/api/expenses/'),
  expenseById: routeById('/api/expenses/'),
  exportPdf: routeWithQuery<'/api/data-export/pdf/', { tz: string }>(
    '/api/data-export/pdf/',
  ),
  scanReceipt: route('/api/receipts/scan/'),
  categories: route('/api/categories/'),
  categoryById: routeById('/api/categories/'),
  limits: route('/api/limits/'),
  limitById: routeById('/api/limits/'),
  notifications: routeWithQuery<
    '/api/notifications/',
    { limit?: number; cursor?: string }
  >('/api/notifications/'),
  notificationById: routeById('/api/notifications/'),
  notificationsReadAll: route('/api/notifications/read-all/'),
  recurring: routeWithQuery<'/api/recurring/', { tz?: string }>(
    '/api/recurring/',
  ),
  recurringById: routeById('/api/recurring/'),
  time: routeWithRequiredQuery<
    '/api/time/',
    { from?: string; to: string; tz?: string }
  >('/api/time/'),
  timeMoves: routeWithRequiredQuery<
    '/api/time/moves/',
    { from: string; to: string }
  >('/api/time/moves/'),
  timeTasks: route('/api/time/tasks/'),
  timeBacklog: route('/api/time/backlog/'),
  timeBacklogById: routeById('/api/time/backlog/'),
  timeTaskById: routeById('/api/time/tasks/'),
  timeTaskAttachments: (taskId: string) =>
    `/api/time/tasks/${taskId}/attachments/` as const,
  timeAttachmentById: routeById('/api/time/attachments/'),
  dataChangeEvents: route('/api/data-changes/events/'),
  timeAttachmentEvents: route('/api/time/attachments/events/'),
  timeTaskComments: (taskId: string) =>
    `/api/time/tasks/${taskId}/comments/` as const,
  timeCommentById: routeById('/api/time/comments/'),
  timeTaskHistory: (taskId: string) =>
    `/api/time/tasks/${taskId}/history/` as const,
  timeRecurring: route('/api/time/recurring/'),
  timeRecurringById: routeById('/api/time/recurring/'),
  timeCategories: route('/api/time/categories/'),
  timeCategoryById: routeById('/api/time/categories/'),
  timePriorities: route('/api/time/priorities/'),
  timePriorityById: routeById('/api/time/priorities/'),
  timeTemplates: route('/api/time/templates/'),
  timeTemplateById: routeById('/api/time/templates/'),
  timeStatuses: route('/api/time/statuses/'),
  knowledge: routeWithQuery<'/api/knowledge/'>('/api/knowledge/'),
  knowledgeCategories: route('/api/knowledge/categories/'),
  knowledgeCategoryById: routeById('/api/knowledge/categories/'),
  knowledgeCatalogs: route('/api/knowledge/catalogs/'),
  knowledgeCatalogById: routeById('/api/knowledge/catalogs/'),
  knowledgeTags: route('/api/knowledge/tags/'),
  knowledgeTagById: routeById('/api/knowledge/tags/'),
  knowledgeTopics: route('/api/knowledge/topics/'),
  knowledgeTopicById: routeById('/api/knowledge/topics/'),
  knowledgeReels: route('/api/knowledge/reels/'),
  knowledgeReelById: routeById('/api/knowledge/reels/'),
  knowledgeReelMedia: (id: string) =>
    `/api/knowledge/reels/${id}/media/` as const,
  knowledgeTopicProgress: (id: string) =>
    `/api/knowledge/topics/${id}/progress/` as const,
  knowledgeProgress: route('/api/knowledge/progress/'),
  knowledgeDemo: route('/api/knowledge/demo/'),
  /** Exam attempts and best result (account when signed in, else device session). */
  knowledgeExamAttempts: route('/api/knowledge/exams/attempts/'),
  /** Saves a finished exam attempt. */
  knowledgeExamResults: route('/api/knowledge/exams/results/'),
  knowledgeShares: route('/api/knowledge/shares/'),
  knowledgeShareById: routeById('/api/knowledge/shares/'),
  /** Anonymous read of a shared tree (no session). */
  shareOpen: route('/api/share/open/'),
  /** Finished reels of a share link: POST reads, PUT marks (account or device session). */
  shareProgress: route('/api/share/progress/'),
  shareRating: route('/api/share/rating/'),
  settings: route('/api/settings/'),
  mcpTokens: route('/api/mcp-tokens/'),
  mcpTokenById: routeById('/api/mcp-tokens/'),
  mcpTokenRotate: (id: string) => `/api/mcp-tokens/${id}/rotate/` as const,
  mcpTokenExtend: (id: string) => `/api/mcp-tokens/${id}/extend/` as const,
  mcpTokenRevoke: (id: string) => `/api/mcp-tokens/${id}/revoke/` as const,
  mcpTokenResume: (id: string) => `/api/mcp-tokens/${id}/resume/` as const,
  mcp: route('/api/mcp/'),
  mcpUploads: route('/api/mcp/uploads/'),
  financeTour: route('/api/finance-tour/'),
  push: route('/api/push/'),
  avatar: route('/api/avatar/'),
  devicePhoto: route('/api/device-photo/'),
  suggestions: route('/api/suggestions/'),
  authLogin: route('/api/auth/login/'),
  authRegister: route('/api/auth/register/'),
  authLogout: route('/api/auth/logout/'),
  authMe: route('/api/auth/me/'),
  authAccounts: route('/api/auth/accounts/'),
  authSwitch: route('/api/auth/switch/'),
  authCallback: route('/api/auth/callback/'),
  authConfirm: route('/api/auth/confirm/'),
  authForgotPassword: route('/api/auth/forgot-password/'),
  authResetPassword: route('/api/auth/reset-password/'),
};

export type ApiRouteKey = keyof typeof API_ROUTER;

export const normalizePath = (path: string): string => {
  if (!path || path === '/') return '/';
  return path.endsWith('/') ? path : `${path}/`;
};
