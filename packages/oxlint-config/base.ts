import { defineConfig } from 'oxlint';

export const base = defineConfig({
  plugins: ['eslint', 'typescript'],
  jsPlugins: ['eslint-plugin-turbo'],
  categories: { correctness: 'warn' },
  rules: {
    // Parity with `eslint:recommended` + `typescript-eslint` recommended (not in oxlint `correctness`).
    'typescript/ban-ts-comment': 'warn',
    'typescript/no-array-constructor': 'warn',
    'typescript/no-empty-object-type': 'warn',
    'typescript/no-explicit-any': 'warn',
    'typescript/no-namespace': 'warn',
    'typescript/no-require-imports': 'warn',
    'typescript/no-unnecessary-type-constraint': 'warn',
    'typescript/no-unsafe-function-type': 'warn',
    'no-case-declarations': 'warn',
    'no-empty': 'warn',
    'no-fallthrough': 'warn',
    'no-prototype-builtins': 'warn',
    'no-regex-spaces': 'warn',
    'no-var': 'warn',
    'prefer-const': 'warn',
    'prefer-rest-params': 'warn',
    'prefer-spread': 'warn',
    'turbo/no-undeclared-env-vars': 'warn',
  },
  ignorePatterns: ['dist/**'],
});
