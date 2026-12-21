import { defineConfig } from 'oxlint';
import { base } from './base.ts';

export const react = defineConfig({
  extends: [base],
  plugins: ['eslint', 'typescript', 'react'],
  jsPlugins: [
    'eslint-plugin-turbo',
    // `react-hooks` name is reserved for the native Rust implementation.
    { name: 'react-hooks-js', specifier: 'eslint-plugin-react-hooks' },
  ],
  env: { browser: true, serviceworker: true },
  rules: {
    'react/react-in-jsx-scope': 'off',
    // Parity with `eslint-plugin-react` recommended.
    'react/display-name': 'warn',
    'react/jsx-no-comment-textnodes': 'warn',
    'react/jsx-no-target-blank': 'warn',
    'react/no-unescaped-entities': 'warn',
    'react/no-unknown-property': 'warn',
    'react/require-render-return': 'warn',
    // Same checks come from `react-hooks-js` below.
    'react/purity': 'off',
    'react/immutability': 'off',
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',
    'react-hooks-js/static-components': 'error',
    'react-hooks-js/use-memo': 'error',
    'react-hooks-js/preserve-manual-memoization': 'error',
    'react-hooks-js/incompatible-library': 'warn',
    'react-hooks-js/immutability': 'error',
    'react-hooks-js/globals': 'error',
    'react-hooks-js/refs': 'error',
    'react-hooks-js/set-state-in-effect': 'error',
    'react-hooks-js/error-boundaries': 'error',
    'react-hooks-js/purity': 'error',
    'react-hooks-js/set-state-in-render': 'error',
    'react-hooks-js/unsupported-syntax': 'warn',
    'react-hooks-js/config': 'error',
    'react-hooks-js/gating': 'error',
    // Allow stripping props with `_prefixed` names (e.g. `variant: _variant`).
    '@typescript-eslint/no-unused-vars': [
      'warn',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      },
    ],
  },
});
