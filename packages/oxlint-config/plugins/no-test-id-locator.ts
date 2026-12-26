import type { Context, Rule, Visitor } from './types.ts';

// e2e specs reach elements through the type-safe `getByE2e` / `getByE2ePrefix`.
export const noTestIdLocator: Rule = {
  create(context: Context): Visitor {
    return {
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type !== 'MemberExpression' ||
          callee.property.type !== 'Identifier' ||
          callee.property.name !== 'getByTestId'
        ) {
          return;
        }
        context.report({
          node,
          message: 'Use getByE2e / getByE2ePrefix from the e2e context.',
        });
      },
    };
  },
};
