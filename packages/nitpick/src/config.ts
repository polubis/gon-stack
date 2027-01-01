export type CheckContext = {
  files: string[];
  readText: (file: string) => Promise<string>;
  git: {
    commitMessages: string[];
    stagedAddedFiles: string[];
    stagedFiles: string[];
    lastCommitMessages: (count: number) => Promise<string[]>;
  };
  report: (message: string) => void;
  meta: { ruleId: string; projectRoot: string };
};

export type McpServer =
  | {
      type?: 'stdio';
      command: string;
      args?: string[];
      env?: Record<string, string>;
    }
  | { type: 'http' | 'sse'; url: string; headers?: Record<string, string> };

export type Settings = {
  name?: 'settings.json' | 'settings.local.json';
  permissions?: {
    allow?: string[];
    ask?: string[];
    deny?: string[];
    defaultMode?: string;
    additionalDirectories?: string[];
  };
  hooks?: Record<string, unknown>;
  env?: Record<string, string>;
  mcp?: Record<string, McpServer>;
  [key: string]: unknown;
};

type Ctx<I extends string, K extends string> = {
  ref: (id: I) => string;
  file: (key: K) => string;
  insert: (key: K) => string;
};

type Doc<I extends string, K extends string> =
  string | { file: string } | ((ctx: Ctx<I, K>) => string);

type CheckRun = (context: CheckContext) => void | Promise<void>;

/** `preCommit` is the cheap part of a check, run before the commit message exists. */
type Check =
  | { run: CheckRun; preCommit?: CheckRun; fix: string }
  | { run?: undefined; preCommit?: undefined; fix?: string };

type Output = {
  path: string;
  root: string;
  toc?: {
    agents?: boolean;
    commands?: boolean;
    skills?: boolean;
    rules?: boolean;
    refs?: boolean;
  };
};

/** `values` fill the `{{value:name}}` placeholders of the file. */
export type RefSource =
  string | { file: string; listed?: boolean; values?: Record<string, string> };

export type RuleUnit<I extends string = never, K extends string = never> = {
  doc: Doc<I, K>;
  include?: string[];
  exclude?: string[];
  refs?: Record<string, RefSource>;
  listed?: boolean;
  unlisted?: boolean;
} & Check;

export type EntryDoc<I extends string, K extends string> =
  string | { file: string } | ((ctx: Ctx<I, K> & { header: string }) => string);

type AgentUnit<I extends string, K extends string> = {
  doc: Doc<I, K>;
  frontmatter?: Record<string, string>;
};

type SkillUnit = { source: string };

export type CommandFrontmatter = {
  description: string;
  'argument-hint'?: string;
  'allowed-tools'?: string;
  model?: string;
};

/** Node script, relative to the project root, run when the user types the command. */
export type CommandHook = { script: string; timeout?: number };

type CommandUnit<I extends string, K extends string> = {
  doc: Doc<I, K>;
  frontmatter: CommandFrontmatter;
  hook?: CommandHook;
};

export type Plugin = { id: string; settings: Settings };

export type Config = {
  settings?: Settings;
  plugins?: Plugin[];
  entry?: { doc: EntryDoc<string, string> };
  rules: Record<string, Record<string, RuleUnit<string, string>>>;
  /** Globs per rule group or file rule: its rule file loads only for matching paths. */
  paths?: Record<string, string[]>;
  agents?: Record<string, AgentUnit<string, string>>;
  skills?: Record<string, SkillUnit>;
  commands?: Record<string, CommandUnit<string, string>>;
  refs?: Record<string, RefSource>;
  output?: Output[];
};

export type ListedRule = RuleUnit<string, string> & {
  id: string;
  group: string;
};

export const listRules = (value: Config): ListedRule[] =>
  Object.entries(value.rules).flatMap(([group, units]) =>
    Object.entries(units).map(([id, unit]) => ({ ...unit, id, group })),
  );

export const config = <
  const G extends string,
  const I extends string,
  const A extends string = never,
  const S extends string = never,
  const C extends string = never,
  const F extends Record<string, RefSource> = Record<never, never>,
>(value: {
  settings?: Settings;
  plugins?: Plugin[];
  entry?: { doc: EntryDoc<G | I | A | S | C, keyof F & string> };
  rules: {
    [K in G]: {
      [J in I]?: RuleUnit<
        NoInfer<G | I | A | S | C>,
        NoInfer<keyof F & string>
      >;
    };
  };
  paths?: Partial<Record<NoInfer<G | I>, string[]>>;
  agents?: {
    [K in A]: AgentUnit<NoInfer<G | I | A | S | C>, keyof F & string>;
  };
  skills?: { [K in S]: SkillUnit };
  commands?: {
    [K in C]: CommandUnit<NoInfer<G | I | A | S | C>, keyof F & string>;
  };
  refs?: F;
  output?: Output[];
}): Config => {
  const result = value as unknown as Config;
  const plugins = new Set<string>();
  for (const { id } of result.plugins ?? []) {
    if (plugins.has(id)) throw new Error(`Duplicate plugin "${id}"`);
    plugins.add(id);
  }
  const seen = new Set<string>();
  for (const id of [
    ...listRules(result).map((rule) => rule.id),
    ...Object.keys(result.agents ?? {}),
    ...Object.keys(result.skills ?? {}),
    ...Object.keys(result.commands ?? {}),
  ]) {
    if (seen.has(id)) throw new Error(`Duplicate unit id "${id}"`);
    seen.add(id);
  }
  return result;
};
