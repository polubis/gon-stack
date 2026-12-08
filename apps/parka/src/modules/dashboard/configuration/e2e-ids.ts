export const DASHBOARD_E2E_IDS = [
  'dashboard:main',
  'dashboard:finance',
  'dashboard:finance-total',
  'dashboard:time',
  'dashboard:knowledge',
  'dashboard:notifications',
] as const;

export type DashboardE2eId = (typeof DASHBOARD_E2E_IDS)[number];
