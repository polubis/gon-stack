export const KNOWLEDGE_E2E_IDS = [
  'knowledge:main',
  'knowledge:toast',
  'knowledge:load-error',
  'knowledge:code-language',
  'knowledge:skeleton',
  'knowledge:summary',
  'knowledge:progress',
  'knowledge:total',
  'knowledge:done',
  'knowledge:unfinished',
  'knowledge:stats',
  'knowledge:stats-skeleton',
  'knowledge:stats-status',
  'knowledge:stats-categories',
  'knowledge:stats-catalogs',
  'knowledge:stats-activity',
  'knowledge:stats-tags',
  'knowledge:stats-tags-empty',
  'knowledge:stats-details',
  'knowledge:stats-reels',
  'knowledge:stats-backlog',
  'knowledge:catalog-prev',
  'knowledge:catalog-next',
  'knowledge:catalog-picker',
  'knowledge:filters-catalog-picker',
  'knowledge:catalog-label',
  'knowledge:list',
  'knowledge:empty',
  'knowledge:empty-demo',
  'knowledge:empty-catalog',
  'knowledge:empty-filters',
  'knowledge:empty-clear-filters',
  'knowledge:demo',
  'knowledge:add-trigger',
  'knowledge:add-fab',
  'knowledge:add-menu',
  'knowledge:filters-open',
  'knowledge:filters-drawer',
  'knowledge:filter-direction',
  'knowledge:filters-clear',
  'knowledge:filters-apply',
  'knowledge:filter-query',
  'knowledge:backlog-open',
  'knowledge:backlog-dialog',
  'knowledge:backlog-clear-filters',
  'knowledge:backlog-filters-note',
  'knowledge:topics-dialog',
  'knowledge:topics-toggle',
  'knowledge:structure-open',
  'knowledge:list-dialog',
  'knowledge:list-add',
  'knowledge:topic-dialog',
  'knowledge:topic-title',
  'knowledge:topic-description',
  'knowledge:topic-catalog',
  'knowledge:catalog-manage',
  'knowledge:tag-manage',
  'knowledge:topic-day',
  'knowledge:topic-backlog',
  'knowledge:topic-save',
  'knowledge:topic-cancel',
  'knowledge:topic-delete',
  'knowledge:category-dialog',
  'knowledge:category-name',
  'knowledge:category-save',
  'knowledge:category-cancel',
  'knowledge:category-delete',
  'knowledge:catalog-dialog',
  'knowledge:catalog-name',
  'knowledge:catalog-description',
  'knowledge:catalog-category',
  'knowledge:catalog-save',
  'knowledge:catalog-cancel',
  'knowledge:catalog-delete',
  'knowledge:tag-dialog',
  'knowledge:tag-name',
  'knowledge:tag-save',
  'knowledge:tag-cancel',
  'knowledge:tag-delete',
  'knowledge:form-color',
  'knowledge:delete-dialog',
  'knowledge:delete-confirm',
  'knowledge:delete-cancel',
  'knowledge:reels-dialog',
  'knowledge:reel-body',
  'knowledge:reels-save',
  'knowledge:reel-viewer',
  'knowledge:viewer-jump',
  'knowledge:reel-jump',
  'knowledge:viewer-title',
  'knowledge:viewer-status',
  'knowledge:viewer-stage',
  'knowledge:exam-notice',
  'knowledge:exam-start',
  'knowledge:exam-cancel',
  'knowledge:exam-submit',
  'knowledge:exam-retry',
  'knowledge:exam-save-retry',
  'knowledge:viewer-skeleton',
  'knowledge:viewer-error',
  'knowledge:viewer-empty',
  'knowledge:viewer-complete',
  'knowledge:viewer-prev',
  'knowledge:viewer-copy',
  'knowledge:viewer-reset',
  'knowledge:viewer-done',
  'knowledge:viewer-next',
  'knowledge:viewer-prev-lesson-cta',
  'knowledge:viewer-next-lesson-cta',
  'knowledge:shares-dialog',
  'knowledge:shares-add',
  'knowledge:shares-empty',
  'knowledge:shares-skeleton',
  'knowledge:shares-error',
  'knowledge:shares-retry',
  'knowledge:shares-list',
  'knowledge:share-dialog',
  'knowledge:share-name',
  'knowledge:share-slug',
  'knowledge:share-password',
  'knowledge:share-password-change',
  'knowledge:share-password-remove',
  'knowledge:share-password-keep',
  'knowledge:share-limit-time',
  'knowledge:share-expires',
  'knowledge:share-limit-views',
  'knowledge:share-max-views',
  'knowledge:share-reset-views',
  'knowledge:share-tree',
  'knowledge:share-save',
  'knowledge:share-cancel',
  'knowledge:share-delete',
] as const;

export type KnowledgeDynamicE2eId =
  | `knowledge:catalog:${string}`
  | `knowledge:catalog-option:${string}`
  | `knowledge:topic:${string}`
  | `knowledge:topic-play:${string}`
  | `knowledge:topic-edit:${string}`
  | `knowledge:topic-reels:${string}`
  | `knowledge:topic-delete:${string}`
  | `knowledge:topic-reset:${string}`
  | `knowledge:topic-move-today:${string}`
  | `knowledge:topic-more:${string}`
  | `knowledge:structure-open:${string}`
  | `knowledge:list-edit:${string}`
  | `knowledge:reel:${string}`
  | `knowledge:viewer-reel:${string}`
  | `knowledge:viewer-segment:${string}`
  | `knowledge:reel-jump-item:${string}`
  | `knowledge:reel-upload:${string}`
  | `knowledge:reel-media-remove:${string}`
  | `knowledge:reel-media:${string}`
  | `knowledge:reel-preview:${string}`
  | `knowledge:reel-up:${string}`
  | `knowledge:reel-down:${string}`
  | `knowledge:reel-delete:${string}`
  | `knowledge:reel-body:${string}`
  | `knowledge:share:${string}`
  | `knowledge:share-edit:${string}`
  | `knowledge:share-copy:${string}`
  | `knowledge:share-open:${string}`
  | `knowledge:share-pick:${string}`
  | `knowledge:share-expand:${string}`
  | `knowledge:add-option:${string}`
  | `knowledge:form-color-option:${string}`
  | `knowledge:tag-chip:${string}`
  | `knowledge:modal-close:${string}`;

export type KnowledgeE2eId =
  (typeof KNOWLEDGE_E2E_IDS)[number] | KnowledgeDynamicE2eId;
