/// <reference types="astro/client" />

declare namespace App {
  /** Origin from `site` in astro.config.mjs, without a trailing slash. */
  interface Locals {
    siteDomain: string;
  }
}

// For type-aware lint: plain TypeScript cannot read `.astro` files (`astro check` can).
declare module '*.astro' {
  const component: (props: Record<string, unknown>) => unknown;
  export default component;
}
