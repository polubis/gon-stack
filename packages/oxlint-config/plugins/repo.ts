/**
 * Repo-specific rules (ESLint-compatible JS plugin for Oxlint).
 * Replaces `no-restricted-syntax` selector `CallExpression[callee.property.name='getByTestId']`.
 */
type Node = {
  callee: {
    type: string;
    computed?: boolean;
    property: { type: string; name: string };
  };
};

type Context = {
  report: (descriptor: { node: Node; message: string }) => void;
};

const noGetByTestId = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow raw `getByTestId`; use type-safe e2e fixtures.',
    },
    schema: [],
  },
  create(context: Context) {
    return {
      CallExpression(node: Node) {
        const { callee } = node;
        if (
          callee.type === 'MemberExpression' &&
          !callee.computed &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'getByTestId'
        ) {
          context.report({
            node,
            message: 'Use getByE2e / getByE2ePrefix from the e2e context.',
          });
        }
      },
    };
  },
};

export default {
  meta: { name: 'repo' },
  rules: { 'no-get-by-test-id': noGetByTestId },
};
