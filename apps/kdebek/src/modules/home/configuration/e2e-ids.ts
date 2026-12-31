export type HomeE2eId =
  | 'home:main'
  | 'home:nav-desktop'
  | 'home:nav-toggle'
  | 'home:theme-toggle'
  | 'home:nav-menu-mobile'
  | 'home:hero-heading'
  | 'home:about-gallery'
  | 'home:about-gallery-toggle'
  | 'home:about-gallery-status'
  | 'home:stats'
  | 'home:faq'
  | 'home:booking-cta'
  | 'home:opening-hours'
  | `home:offer-tab:${'private' | 'company'}`
  | `home:offer-service:${string}`
  | 'home:offer-video-placeholder'
  | 'home:offer-video-load'
  | 'home:offer-video-frame';
