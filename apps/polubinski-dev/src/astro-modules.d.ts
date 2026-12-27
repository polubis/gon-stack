// Type-aware lint cannot read .astro files; `tsc` resolves the real ones.
declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
