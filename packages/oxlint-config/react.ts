import { defineConfig } from 'oxlint';
import { base } from './base.ts';

export const react = defineConfig({
  ...base,
  plugins: [...base.plugins, 'react'],
  env: { ...base.env, browser: true, serviceworker: true },
  settings: { react: { version: '19.3.0' } },
  rules: {
    ...base.rules,
    'react/display-name': 'error',
    'react/jsx-no-comment-textnodes': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/no-unescaped-entities': 'error',
    'react/no-unknown-property': 'error',
    'react/require-render-return': 'error',
    'react/rules-of-hooks': 'error',
    'react/unsupported-syntax': 'error',
    // Allow stripping props with `_prefixed` names (e.g. `variant: _variant`).
    'eslint/no-unused-vars': [
      'error',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      },
    ],
  },
});
