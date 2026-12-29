export type UiE2eId =
  | 'ui:error-retry'
  | 'ui:toast-close'
  | 'ui:toast-retry'
  | 'ui:empty-icon'
  | 'ui:empty-title'
  | 'ui:empty-description'
  | 'ui:stats-open'
  | 'ui:stats-dialog'
  | 'ui:stats-close'
  | 'ui:fold-toggle'
  | 'ui:fold-dialog'
  | 'ui:fold-close'
  | 'ui:scope-dialog'
  | 'ui:scope-confirm'
  | 'ui:scope-cancel'
  | `ui:scope:${'all' | 'this' | 'thisAndFollowing' | 'following'}`
  | `ui:option:${string}`;
