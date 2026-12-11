export const FEATURE_NAME = 'Dashboard';

/** Tech code per widget; each widget fails on its own. */
export const ERROR_CODES = {
  finance: 'DASHBOARD_FINANCE_LOAD',
  time: 'DASHBOARD_TIME_LOAD',
  knowledge: 'DASHBOARD_KNOWLEDGE_LOAD',
  notifications: 'DASHBOARD_NOTIFICATIONS_LOAD',
  render: 'DASHBOARD_RENDER',
} as const;

/** Limit use from which the ring turns warn. */
export const WARN_PCT = 80;

export const TOP_CATEGORIES = 3;

/** Open tasks of today the tile shows before the fade; the rest opens in a popup. */
export const TODAY_TASKS = 4;

/** Days ahead the week strip shows, today included. */
export const WEEK_DAYS = 7;

/** Days back a not-done task still counts as overdue. */
export const OVERDUE_DAYS = 14;

export const FOCUS_TOPICS = 3;

export const RECENT_NOTIFICATIONS = 3;
