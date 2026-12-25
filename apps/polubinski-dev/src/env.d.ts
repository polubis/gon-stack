/// <reference types="astro/client" />

// For type-aware lint: plain TypeScript cannot read `.astro` files (`astro check` can).
declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
