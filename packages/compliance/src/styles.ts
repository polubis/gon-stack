export type ThemeToken =
  | 'surface'
  | 'text'
  | 'muted'
  | 'accent'
  | 'on-accent'
  | 'border'
  | 'track'
  | 'overlay'
  | 'shadow'
  | 'font'
  | 'heading'
  | 'heading-font'
  | 'heading-style'
  | 'z-dialog'
  | 'z-toast'
  | 'z-reopen';

export type Theme = Partial<Record<ThemeToken, string>>;

/** Standalone fallbacks only: every app is expected to map its own design tokens through `theme`. */
const fallbacks: Record<ThemeToken, string> = {
  surface: 'Canvas',
  text: 'CanvasText',
  muted: 'GrayText',
  accent: 'AccentColor',
  'on-accent': 'AccentColorText',
  border: 'color-mix(in srgb, CanvasText 20%, transparent)',
  track: 'color-mix(in srgb, CanvasText 25%, transparent)',
  overlay: 'color-mix(in srgb, CanvasText 60%, transparent)',
  shadow: '0 0.5rem 2rem color-mix(in srgb, CanvasText 25%, transparent)',
  font: 'inherit',
  heading: 'CanvasText',
  'heading-font': 'inherit',
  'heading-style': 'normal',
  'z-dialog': '100',
  'z-toast': '110',
  'z-reopen': '90',
};

export const themeVariable = (prefix: string, token: ThemeToken): string =>
  `--${prefix}-${token}`;

const v = (prefix: string, token: ThemeToken): string =>
  `var(${themeVariable(prefix, token)}, ${fallbacks[token]})`;

/** All rules hang off unique `.{prefix}-*` classes, sizes in rem. */
export const buildStyles = (p: string): string => {
  const c = (name: string) => `.${p}-${name}`;

  return `
${c('root')}{font-family:${v(p, 'font')};color:${v(p, 'text')};}
${c('overlay')}{position:fixed;inset:0;z-index:${v(p, 'z-dialog')};background:${v(p, 'overlay')};}
${c('overlay')}[hidden],${c('banner')}[hidden],${c('preferences')}[hidden],${c('reopen')}[hidden],${c('toast')}[hidden]{display:none;}
${c('banner')},${c('preferences')}{position:fixed;z-index:${v(p, 'z-dialog')};box-sizing:border-box;display:flex;flex-direction:column;gap:1rem;max-height:calc(100dvh - 2rem);overflow-y:auto;background:${v(p, 'surface')};color:${v(p, 'text')};border:0.0625rem solid ${v(p, 'border')};border-radius:1.5rem;--${p}-gutter:0rem;--${p}-pad:1.25rem;padding:var(--${p}-pad) calc(var(--${p}-pad) - var(--${p}-gutter));box-shadow:${v(p, 'shadow')};}
${c('banner')}:focus,${c('preferences')}:focus{outline:none;}
${c('banner')}{left:1rem;right:1rem;bottom:1rem;margin-inline:auto;max-width:28rem;}
${c('preferences')}{left:1rem;right:1rem;top:50%;transform:translateY(-50%);margin-inline:auto;max-width:32rem;}
${c('header')}{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;}
${c('title')}{margin:0;font-family:${v(p, 'heading-font')};font-style:${v(p, 'heading-style')};color:${v(p, 'heading')};font-size:1.25rem;line-height:1.3;font-weight:700;}
${c('description')}{margin:0;font-size:0.875rem;line-height:1.6;color:${v(p, 'muted')};}
${c('description--hidden')}{position:absolute;width:0.0625rem;height:0.0625rem;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
${c('link')}{align-self:flex-start;font-size:0.875rem;font-weight:500;color:${v(p, 'accent')};text-decoration:underline;text-underline-offset:0.125rem;}
${c('actions')}{display:flex;flex-direction:column;gap:0.5rem;}
${c('banner')} ${c('actions')}{display:grid;grid-template-columns:1fr 1fr;}
${c('banner')} ${c('actions')}>:first-child{grid-column:1/-1;}
${c('button')}{cursor:pointer;font:inherit;font-size:0.75rem;font-weight:600;border-radius:9999px;padding:0.625rem 0.5rem;border:0.0625rem solid ${v(p, 'border')};background:transparent;color:${v(p, 'text')};}
${c('button--primary')}{background:${v(p, 'accent')};border-color:${v(p, 'accent')};color:${v(p, 'on-accent')};}
${c('close')}{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:2rem;height:2rem;padding:0;cursor:pointer;border:0;border-radius:9999px;background:transparent;color:${v(p, 'muted')};}
${c('close')} svg,${c('reopen')} svg,${c('toast')} svg{width:1.25rem;height:1.25rem;}
${c('list')}{display:flex;flex-direction:column;max-height:50vh;overflow-y:auto;}
${c('category')}{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;padding:1rem 0;border-bottom:0.0625rem solid ${v(p, 'border')};}
${c('category')}:last-child{border-bottom:0;}
${c('category-title')}{margin:0;font-weight:600;}
${c('category-description')}{margin:0.25rem 0 0;font-size:0.875rem;line-height:1.6;color:${v(p, 'muted')};}
${c('always-active')}{flex-shrink:0;font-size:0.75rem;font-weight:600;color:${v(p, 'accent')};}
${c('switch')}{position:relative;flex-shrink:0;width:2.75rem;height:1.5rem;padding:0;cursor:pointer;border:0;border-radius:9999px;background:${v(p, 'track')};transition:background-color 150ms;}
${c('switch')}:disabled{cursor:default;opacity:0.6;}
${c('switch')}[aria-checked="true"]{background:${v(p, 'accent')};}
${c('switch')}::after{content:"";position:absolute;top:0.125rem;left:0.125rem;width:1.25rem;height:1.25rem;border-radius:9999px;background:${v(p, 'surface')};transition:transform 150ms;}
${c('switch')}[aria-checked="true"]::after{transform:translateX(1.25rem);}
${c('reopen')}{position:fixed;left:1rem;bottom:1rem;z-index:${v(p, 'z-reopen')};display:inline-flex;align-items:center;justify-content:center;width:2.75rem;height:2.75rem;padding:0;cursor:pointer;border-radius:9999px;border:0.0625rem solid ${v(p, 'border')};background:${v(p, 'surface')};color:${v(p, 'accent')};box-shadow:${v(p, 'shadow')};}
${c('toast')}{position:fixed;top:1rem;left:1rem;right:1rem;margin-inline:auto;max-width:24rem;z-index:${v(p, 'z-toast')};display:flex;align-items:center;gap:0.75rem;padding:0.75rem 1rem;border-radius:9999px;border:0.0625rem solid ${v(p, 'border')};background:${v(p, 'surface')};color:${v(p, 'text')};box-shadow:${v(p, 'shadow')};}
${c('toast-message')}{flex:1;margin:0;font-size:0.875rem;font-weight:500;}
@media (min-width:40rem){
${c('banner')},${c('preferences')}{--${p}-pad:2rem;}
${c('banner--floating')}{--${p}-pad:1.5rem;max-width:42rem;gap:0.75rem;bottom:1.5rem;}
${c('button')}{font-size:0.875rem;padding:0.625rem 1.25rem;}
${c('actions')},${c('banner')} ${c('actions')}{display:flex;flex-direction:row;justify-content:flex-end;}
}
@media (hover:hover) and (pointer:fine){
${c('banner')},${c('preferences')}{--${p}-gutter:0.75rem;scrollbar-gutter:stable both-edges;}
${c('banner')}::-webkit-scrollbar,${c('preferences')}::-webkit-scrollbar{width:0.75rem;}
${c('banner')}::-webkit-scrollbar-button,${c('preferences')}::-webkit-scrollbar-button{display:none;}
${c('banner')}::-webkit-scrollbar-track,${c('preferences')}::-webkit-scrollbar-track{margin-block:1.5rem;background:transparent;}
${c('banner')}::-webkit-scrollbar-thumb,${c('preferences')}::-webkit-scrollbar-thumb{border:0.25rem solid transparent;border-radius:9999px;background-color:${v(p, 'track')};background-clip:content-box;}
}
@media (prefers-reduced-motion:reduce){${c('switch')},${c('switch')}::after{transition:none;}}
`;
};
