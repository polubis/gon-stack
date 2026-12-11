export const SETTINGS_E2E_IDS = [
  'settings:main',
  'settings:profile-modal',
  'settings:profile-name',
  'settings:save-profile',
  'settings:appearance',
  'settings:notifications',
  'settings:sounds',
  'settings:sound-confirm-dialog',
  'settings:sound-confirm',
  'settings:sound-toast',
  'settings:push-hint',
  'settings:devices',
  'settings:identify-device',
  'settings:devices-empty',
  'settings:devices-empty-new-expense',
  'settings:device-announcement',
  'settings:avatar',
  'settings:avatar-image',
  'settings:avatar-input',
  'settings:load-error',
  'settings:toast',
] as const;

export type SettingsE2eDynamicId =
  | `settings:device:${string}`
  | `settings:device-avatar:${string}`
  | `settings:device-name:${string}`
  | `settings:device-this:${string}`
  | `settings:device-photo-input:${string}`
  | `settings:device-photo-change:${string}`
  | `settings:device-bubble:${string}`
  | `settings:sound:${string}`
  | `settings:sound-play:${string}`
  | `settings:sound-file:${string}`
  | `settings:sound-upload:${string}`
  | `settings:sound-remove:${string}`
  | `settings:sound-name:${string}`
  | `settings:theme:${string}`
  | `settings:theme-icon:${string}`;

export type SettingsE2eId =
  (typeof SETTINGS_E2E_IDS)[number] | SettingsE2eDynamicId;
