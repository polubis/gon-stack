import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Context, NodeOf, Rule, Visitor } from './types.ts';

// Replaces `turbo/no-undeclared-env-vars`: an env var read by the code must be
// declared in turbo.json, otherwise a cached build can ship a stale value.
type TurboTask = { env?: string[]; passThroughEnv?: string[] };
type TurboConfig = {
  globalEnv?: string[];
  globalPassThroughEnv?: string[];
  tasks?: Record<string, TurboTask>;
};

// Set by the runtime/bundler, or hashed by turbo framework inference.
const BUILT_IN = new Set([
  'NODE_ENV',
  'MODE',
  'DEV',
  'PROD',
  'SSR',
  'BASE_URL',
  'SITE',
  'ASSETS_PREFIX',
]);
const FRAMEWORK_PREFIXES = ['PUBLIC_', 'NEXT_PUBLIC_', 'VITE_'];

const findTurboConfig = (from: string): TurboConfig => {
  const file = join(from, 'turbo.json');
  if (existsSync(file)) {
    const config = JSON.parse(readFileSync(file, 'utf8')) as TurboConfig & {
      extends?: string[];
    };
    // Package-level turbo.json only extends the root one.
    if (!config.extends) return config;
  }
  const parent = dirname(from);
  return parent === from ? {} : findTurboConfig(parent);
};

const toPattern = (declared: string) =>
  new RegExp(`^${declared.replaceAll('*', '.*')}$`);

export const createMatcher = (config: TurboConfig) => {
  const patterns = [
    ...(config.globalEnv ?? []),
    ...(config.globalPassThroughEnv ?? []),
    ...Object.values(config.tasks ?? {}).flatMap((task) => [
      ...(task.env ?? []),
      ...(task.passThroughEnv ?? []),
    ]),
  ].map(toPattern);

  return (name: string) =>
    BUILT_IN.has(name) ||
    FRAMEWORK_PREFIXES.some((prefix) => name.startsWith(prefix)) ||
    patterns.some((pattern) => pattern.test(name));
};

type Member = NodeOf<'MemberExpression'>;
type Declarator = NodeOf<'VariableDeclarator'>;
type Key = Member['property'];

const isEnvObject = (node: NonNullable<Declarator['init']>) =>
  node.type === 'MemberExpression' &&
  node.property.type === 'Identifier' &&
  node.property.name === 'env' &&
  ((node.object.type === 'Identifier' && node.object.name === 'process') ||
    node.object.type === 'MetaProperty');

const nameOf = (
  key: { type: Key['type']; name?: unknown; value?: unknown },
  computed: boolean,
) => {
  if (key.type === 'Identifier' && !computed) return String(key.name);
  if (key.type === 'Literal' && typeof key.value === 'string') return key.value;
  return null;
};

export const noUndeclaredEnvVars: Rule = {
  create(context: Context): Visitor {
    const isDeclared = createMatcher(findTurboConfig(context.cwd));
    const check = (node: Member | Declarator, name: string | null) => {
      if (name === null || isDeclared(name)) return;
      context.report({
        node,
        message: `${name} is not declared in turbo.json (env or globalEnv).`,
      });
    };

    return {
      MemberExpression(node) {
        if (!isEnvObject(node.object)) return;
        check(node, nameOf(node.property, node.computed));
      },
      VariableDeclarator(node) {
        if (node.id.type !== 'ObjectPattern') return;
        if (!node.init || !isEnvObject(node.init)) return;
        for (const property of node.id.properties) {
          if (property.type !== 'Property') continue;
          check(node, nameOf(property.key, property.computed));
        }
      },
    };
  },
};
