export const AUTH_E2E_IDS = [
  'auth:main',
  'auth:email',
  'auth:password',
  'auth:submit',
  'auth:forgot',
  'auth:status',
  'auth:google',
  'auth:apple',
  'account-menu:trigger',
  'account-menu:menu',
  'account-menu:name',
  'account-menu:edit',
  'account-menu:loading',
  'account-menu:load-error',
  'account-menu:add',
  'account-menu:logout',
  'account-menu:logout-all',
  'account-menu:logout-dialog',
  'account-menu:logout-confirm',
  'account-menu:switching',
  'account-menu:toast',
  'account-menu:unread-badge',
  'account-menu:notifications',
  'account-menu:settings',
  'account-menu:tour',
] as const;

export type AuthE2eDynamicId = `account-menu:account:${string}`;

export type AuthE2eId = (typeof AUTH_E2E_IDS)[number] | AuthE2eDynamicId;
