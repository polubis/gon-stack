export type CookiesE2eId =
  | 'cookies:dialog'
  | 'cookies:banner'
  | `cookies:toggle:${'necessary' | 'performance'}`
  | 'cookies:preferences'
  | 'cookies:policy-link'
  | 'cookies:customize'
  | 'cookies:accept-all'
  | 'cookies:reject-all'
  | 'cookies:back'
  | 'cookies:save-preferences'
  | 'cookies:reopen';
