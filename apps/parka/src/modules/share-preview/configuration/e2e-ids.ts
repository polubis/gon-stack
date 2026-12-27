export const SHARE_PREVIEW_E2E_IDS = [
  'share-preview:main',
  'share-preview:policy-link',
  'share-preview:skeleton',
  'share-preview:error',
  'share-preview:password-form',
  'share-preview:password',
  'share-preview:password-submit',
  'share-preview:password-error',
  'share-preview:locked',
  'share-preview:title',
  'share-preview:views-left',
  'share-preview:expires',
  'share-preview:limits',
  'share-preview:saved-to',
  'share-preview:empty',
  'share-preview:start',
  'share-preview:progress',
  'share-preview:progress-error',
  'share-preview:toast',
  'share-preview:rate',
  'share-preview:rate-panel',
  'share-preview:rate-submit',
  'share-preview:rate-burst',
] as const;

export type SharePreviewE2eId =
  | (typeof SHARE_PREVIEW_E2E_IDS)[number]
  | `share-preview:catalog:${string}`
  | `share-preview:topic:${string}`
  | `share-preview:topic-progress:${string}`
  | `share-preview:open:${string}`
  | `share-preview:more:${string}`
  | `share-preview:complete:${string}`
  | `share-preview:rate-option:${string}`;
