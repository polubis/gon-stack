import { noTestIdLocator } from './no-test-id-locator.ts';
import { noUndeclaredEnvVars } from './no-undeclared-env-vars.ts';

export default {
  meta: { name: 'repo' },
  rules: {
    'no-test-id-locator': noTestIdLocator,
    'no-undeclared-env-vars': noUndeclaredEnvVars,
  },
};
