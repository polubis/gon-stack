import { fileURLToPath } from 'node:url';
import { defineConfig } from 'oxlint';

// Oxlint resolves plugin paths against the consuming config, so keep them absolute.
export const repoPlugin = fileURLToPath(
  new URL('./plugins/repo.ts', import.meta.url),
);

// `correctness` (Oxlint default) covers most former ESLint rules. The rules listed
// below are the ones ESLint enforced that live outside that category.
export const base = defineConfig({
  options: { typeAware: true, typeCheck: true },
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc'],
  categories: { correctness: 'error' },
  jsPlugins: [repoPlugin],
  env: { builtin: true },
  ignorePatterns: [
    '**/dist/**',
    '**/.astro/**',
    '**/.next/**',
    '**/.wrangler/**',
    '**/out/**',
    '**/build/**',
    '**/next-env.d.ts',
    '**/worker-configuration.d.ts',
    '**/playwright-report/**',
    '**/test-results/**',
    '**/coverage/**',
  ],
  rules: {
    'no-case-declarations': 'error',
    'no-empty': 'error',
    'no-fallthrough': 'error',
    'no-prototype-builtins': 'error',
    'no-regex-spaces': 'error',
    'no-var': 'error',
    'prefer-const': 'error',
    'prefer-rest-params': 'error',
    'prefer-spread': 'error',
    'typescript/ban-ts-comment': 'error',
    'typescript/no-empty-object-type': 'error',
    'typescript/no-explicit-any': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'repo/no-undeclared-env-vars': 'error',
  },
  overrides: [
    {
      // Off for generated Supabase types: the generator writes redundant unions.
      files: ['**/db-schema.ts'],
      rules: { 'typescript/no-redundant-type-constituents': 'off' },
    },
    {
      // Off for tests: they patch native prototype methods on purpose, fixing
      // means rewriting the fakes.
      files: ['**/__tests__/**', '**/__e2e__/**', '**/*.test.{ts,tsx}'],
      rules: { 'typescript/unbound-method': 'off' },
    },
    {
      // Off for tests: spreading `window.location`/`navigator` into a stub is
      // intended, fixing means rewriting the stubs.
      files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
      rules: { 'typescript/no-misused-spread': 'off' },
    },
    {
      // Commented out for tests: hand-written Supabase doubles are thenables on
      // purpose, fixing means rewriting them. Rule comes from `correctness`, so
      // only an explicit `off` disables it.
      files: ['**/__tests__/**', '**/*.test.{ts,tsx}'],
      rules: { 'unicorn/no-thenable': 'off' },
    },
  ],
});
