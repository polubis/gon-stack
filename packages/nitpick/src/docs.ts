import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, posix, relative, resolve } from 'node:path';
import { listRules } from './config.js';
import type {
  CommandFrontmatter,
  CommandHook,
  Config,
  EntryDoc,
  RefSource,
} from './config.js';
import { buildSettings } from './settings.js';
import type { SettingsSource } from './settings.js';

type Docs = {
  files: Map<string, string | Uint8Array>;
  outputDir: string;
  problems: string[];
  rulePaths: Map<string, string>;
};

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

const DEFAULT_OUTPUT: Output[] = [{ path: '.ai', root: 'AGENTS.md' }];
const REF = /\{\{ref:([^}\s]+)\}\}/g;
const VALUE = /\{\{value:([^}\s]+)\}\}/g;

const BACKSLASH = String.fromCharCode(92);

const readSource = (configDir: string, file: string): string =>
  readFileSync(resolve(configDir, file), 'utf8').replaceAll('\r\n', '\n');

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^(#{1,5})(\s)/;

const shiftHeadings = (text: string): string => {
  let fenced = false;
  return text
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) fenced = !fenced;
      return fenced ? line : line.replace(HEADING, '$1#$2');
    })
    .join('\n');
};

const instructionPath = (id: string): string => posix.join('rules', `${id}.md`);

const keysIn = (text: string): string[] =>
  [...text.matchAll(REF)].map((match) => match[1] as string);

const link = (from: string, to: string, label: string): string =>
  `[${label}](${posix.relative(posix.dirname(from), to)})`;

const readSources = (
  refs: Record<string, string>,
  configDir: string,
  problems: string[],
): Map<string, string> => {
  const sources = new Map<string, string>();
  for (const [key, source] of Object.entries(refs)) {
    try {
      sources.set(key, readSource(configDir, source));
    } catch {
      problems.push(`Knowledge "${key}": missing file ${source}`);
    }
  }
  return sources;
};

const findCycles = (graph: Map<string, string[]>): string[] => {
  const problems: string[] = [];
  const done = new Set<string>();
  const visit = (key: string, path: string[]): void => {
    if (done.has(key)) return;
    const at = path.indexOf(key);
    if (at !== -1) {
      problems.push(
        `Reference cycle: ${[...path.slice(at), key].join(' -> ')}`,
      );
      return;
    }
    for (const next of graph.get(key) ?? []) {
      if (next !== key) visit(next, [...path, key]);
    }
    done.add(key);
  };
  for (const key of graph.keys()) visit(key, []);
  return problems;
};

const fillValues = (
  sources: Map<string, string>,
  values: Map<string, Record<string, string>>,
  problems: string[],
): void => {
  for (const [key, text] of sources)
    sources.set(
      key,
      text.replace(VALUE, (placeholder, name: string) => {
        const value = values.get(key)?.[name];
        if (value !== undefined) return value;
        problems.push(`Knowledge "${key}": no value "${name}"`);
        return placeholder;
      }),
    );
};

const validateRefs = (
  refs: Record<string, string>,
  sources: Map<string, string>,
): string[] => {
  const problems: string[] = [];
  const graph = new Map<string, string[]>();
  for (const [key, text] of sources) {
    const targets = keysIn(text);
    graph.set(key, targets);
    for (const target of targets) {
      if (target === key)
        problems.push(`Knowledge "${key}": references itself`);
      else if (!(target in refs)) {
        problems.push(`Knowledge "${key}": unknown ref "${target}"`);
      }
    }
  }
  return [...problems, ...findCycles(graph)];
};

type Doc = EntryDoc<string, string>;

const GROUP_NAME = /^[\w-]+$/;

const scopeHead = (globs: string[] | undefined): string =>
  globs
    ? `---\npaths:\n${globs.map((glob) => `  - ${JSON.stringify(glob)}\n`).join('')}---\n\n`
    : '';

const skillPath = (id: string): string => posix.join('skills', id, 'SKILL.md');

const agentPath = (id: string): string => posix.join('agents', `${id}.md`);

const commandPath = (id: string): string => posix.join('commands', `${id}.md`);

// JSON strings are valid YAML: `[a] [b]` or `a: b` stay plain text
const commandHead = (
  frontmatter: CommandFrontmatter,
  hook: CommandHook | undefined,
): string => {
  const lines = Object.entries(frontmatter).map(
    ([key, value]) => `${key}: ${JSON.stringify(value)}`,
  );
  // the hook fires only on a typed command: a model call would skip it
  if (hook) lines.push('disable-model-invocation: true');
  return `---\n${lines.join('\n')}\n---\n\n`;
};

const commandHook = (id: string, { script, timeout = 600 }: CommandHook) => ({
  matcher: `^${id}$`,
  hooks: [
    {
      type: 'command',
      command: `node "$CLAUDE_PROJECT_DIR/${script}"`,
      timeout,
    },
  ],
});

const groupPath = (group: string): string => posix.join('rules', `${group}.md`);

const walk = (dir: string, prefix = ''): string[] =>
  readdirSync(dir)
    .sort()
    .flatMap((name) =>
      statSync(join(dir, name)).isDirectory()
        ? walk(join(dir, name), `${prefix}${name}/`)
        : [`${prefix}${name}`],
    );

const FRONTMATTER = /^---\n([\s\S]*?)\n---(\n|$)/;

const frontmatterOf = (text: string): Map<string, string> =>
  new Map(
    (FRONTMATTER.exec(text)?.[1] ?? '').split('\n').flatMap((line) => {
      const at = line.indexOf(':');
      if (at < 1) return [];
      const value = line
        .slice(at + 1)
        .trim()
        .replace(/^(["'])(.*)\1$/, '$2');
      return [[line.slice(0, at).trim(), value] as [string, string]];
    }),
  );

const readSkill = (
  id: string,
  dir: string,
  problems: string[],
): Map<string, string | Uint8Array> => {
  const files = new Map<string, string | Uint8Array>();
  let names: string[];
  try {
    names = walk(dir);
  } catch {
    problems.push(`Skill "${id}": missing directory ${dir}`);
    return files;
  }
  for (const name of names) {
    const bytes = readFileSync(join(dir, name));
    files.set(
      name,
      name.endsWith('.md')
        ? bytes.toString('utf8').replaceAll('\r\n', '\n')
        : bytes,
    );
  }
  const main = files.get('SKILL.md');
  if (typeof main !== 'string') {
    problems.push(`Skill "${id}": missing SKILL.md`);
    return files;
  }
  const head = frontmatterOf(main);
  for (const key of ['name', 'description']) {
    if (!head.get(key)) {
      problems.push(`Skill "${id}": frontmatter needs ${key}`);
    }
  }
  if (head.get('name') && head.get('name') !== id) {
    problems.push(`Skill "${id}": frontmatter name differs from id`);
  }
  return files;
};

export const buildDocs = (
  config: Config,
  configDir: string,
  projectRoot: string,
): Docs => {
  const problems: string[] = [];
  const files = new Map<string, string | Uint8Array>();
  const rules = listRules(config);
  const refs: Record<string, string> = {};
  const listedRefs = new Set<string>();
  const values = new Map<string, Record<string, string>>();
  const refInfo = (key: string, value: RefSource) => {
    const info = typeof value === 'string' ? { file: value } : value;
    if (info.values) values.set(key, info.values);
    return { file: info.file, listed: info.listed ?? false };
  };
  for (const [key, value] of Object.entries(config.refs ?? {})) {
    const { file, listed } = refInfo(key, value);
    refs[key] = file;
    if (listed) listedRefs.add(key);
  }
  for (const rule of rules)
    for (const [key, value] of Object.entries(rule.refs ?? {})) {
      const { file, listed } = refInfo(key, value);
      if (key in refs && refs[key] !== file)
        problems.push(
          `Knowledge "${key}": rule "${rule.id}" and config point to different files`,
        );
      else refs[key] = file;
      if (listed) listedRefs.add(key);
    }
  const target = (key: string): string => posix.join('references', `${key}.md`);

  const sources = readSources(refs, configDir, problems);
  fillValues(sources, values, problems);
  problems.push(...validateRefs(refs, sources));

  const [primary = DEFAULT_OUTPUT[0] as Output, ...others] =
    config.output ?? [];
  const agents = Object.entries(config.agents ?? {}).map(([id, unit]) => ({
    ...unit,
    id,
  }));
  const skills = Object.entries(config.skills ?? {}).map(([id, unit]) => ({
    ...unit,
    id,
  }));
  const commands = Object.entries(config.commands ?? {}).map(([id, unit]) => ({
    ...unit,
    id,
  }));
  const unitTargets = new Map<string, string>([
    ...Object.keys(config.rules).map((group): [string, string] => [
      group,
      groupPath(group),
    ]),
    ...rules.map(({ id, group, doc }): [string, string] => [
      id,
      typeof doc === 'object' ? instructionPath(id) : groupPath(group),
    ]),
    ...agents.map(({ id }): [string, string] => [id, agentPath(id)]),
    ...skills.map(({ id }): [string, string] => [id, skillPath(id)]),
    ...commands.map(({ id }): [string, string] => [id, commandPath(id)]),
  ]);

  const resolveDoc = (
    doc: Doc,
    label: string,
    from: string,
    extra = { header: '' },
  ): string | undefined => {
    if (typeof doc === 'string') return doc;
    const read = (path: string): string | undefined => {
      try {
        return readSource(configDir, path);
      } catch {
        problems.push(`${label}: missing file ${path}`);
        return undefined;
      }
    };
    const unknown = (key: string): string => {
      problems.push(`${label}: unknown ref "${key}"`);
      return key;
    };
    const ctx = {
      ref: (id: string): string => {
        const to = unitTargets.get(id);
        return to === undefined ? unknown(id) : link(from, to, id);
      },
      file: (key: string): string =>
        key in refs ? link(from, target(key), key) : unknown(key),
      insert: (key: string): string => {
        if (!(key in refs)) return unknown(key);
        return shiftHeadings(sources.get(key) ?? '')
          .replace(REF, (_, ref: string) => ctx.file(ref))
          .trim();
      },
      ...extra,
    };
    if (typeof doc === 'function') return doc(ctx);
    return read(doc.file)?.replace(REF, (_, key: string) => ctx.file(key));
  };

  const ids = new Set<string>();
  for (const { id } of [...rules, ...agents, ...skills, ...commands]) {
    if (ids.has(id)) problems.push(`Duplicate id "${id}"`);
    ids.add(id);
  }
  for (const group of Object.keys(config.rules)) {
    if (!GROUP_NAME.test(group)) {
      problems.push(`Group "${group}": use letters, digits, "_" or "-"`);
    }
    if (ids.has(group)) {
      problems.push(`Group "${group}": same name as a rule id file`);
    }
  }

  const instructionFiles = new Map<string, string>();
  for (const { id, doc, run, fix } of rules) {
    if (run && !fix) {
      problems.push(`Rule "${id}": fix is required when run is defined`);
    }
    if (typeof doc !== 'object') continue;
    const text = resolveDoc(doc, `Rule "${id}"`, instructionPath(id));
    if (text !== undefined)
      instructionFiles.set(
        instructionPath(id),
        `${scopeHead(config.paths?.[id])}${text}`,
      );
  }
  for (const key of Object.keys(config.paths ?? {})) {
    const scopable =
      key in config.rules ||
      rules.some((rule) => rule.id === key && typeof rule.doc === 'object');
    if (!scopable)
      problems.push(`Paths "${key}": not a rule group or file rule`);
  }

  const list = (group: string, from: string): string =>
    rules
      .filter((rule) => rule.group === group && !rule.unlisted)
      .map(
        (rule, index) =>
          `${index + 1}. ${
            typeof rule.doc === 'object'
              ? link(from, instructionPath(rule.id), rule.id)
              : resolveDoc(rule.doc, `Rule "${rule.id}"`, from)
          }`,
      )
      .join('\n');

  const header = '# Information for AI';
  const entry = config.entry
    ? resolveDoc(config.entry.doc, 'Entry', 'root.md', { header })
    : undefined;
  const sections: string[] = config.entry ? [(entry ?? '').trim()] : [header];

  const groupFiles = new Map<string, string>();
  for (const group of Object.keys(config.rules)) {
    const file = groupPath(group);
    const title = group
      .split('-')
      .map((word) => `${word[0]?.toUpperCase()}${word.slice(1)}`)
      .join(' ');
    const head = scopeHead(config.paths?.[group]);
    groupFiles.set(file, `${head}## ${title}\n\n${list(group, file)}\n`);
  }
  const showRules = primary.toc?.rules ?? true;
  const ruleGroups = Object.keys(config.rules).filter(
    (group) =>
      showRules || rules.some((rule) => rule.group === group && rule.listed),
  );
  if (ruleGroups.length > 0) {
    sections.push(
      '## Rule files',
      ruleGroups
        .map(
          (group) => `- ${link('root.md', groupPath(group), groupPath(group))}`,
        )
        .join('\n'),
    );
  }
  if (agents.length > 0) {
    const agentFiles = agents.map(({ id }) => agentPath(id));
    if (primary.toc?.agents ?? true) {
      sections.push(
        '## Agent files',
        agentFiles.map((file) => `- ${link('root.md', file, file)}`).join('\n'),
      );
    }
    for (const [index, { id, doc, frontmatter }] of agents.entries()) {
      const file = agentFiles[index] as string;
      const head = frontmatter
        ? `---\n${Object.entries(frontmatter)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n')}\n---\n\n`
        : '';
      const body = resolveDoc(doc, `Agent "${id}"`, file)?.trim() ?? '';
      groupFiles.set(file, `${head}${body}\n`);
    }
  }
  if (skills.length > 0) {
    if (primary.toc?.skills ?? true) {
      sections.push(
        '## Skill files',
        skills
          .map(({ id }) => `- ${link('root.md', skillPath(id), skillPath(id))}`)
          .join('\n'),
      );
    }
    for (const { id, source } of skills) {
      const tree = readSkill(id, resolve(configDir, source), problems);
      for (const [name, content] of tree) {
        files.set(join(projectRoot, primary.path, 'skills', id, name), content);
      }
    }
  }
  if (commands.length > 0) {
    if (primary.toc?.commands ?? true) {
      sections.push(
        '## Command files',
        commands
          .map(({ id }) => `- ${link('root.md', commandPath(id), id)}`)
          .join('\n'),
      );
    }
    for (const { id, doc, frontmatter, hook } of commands) {
      const file = commandPath(id);
      if (!GROUP_NAME.test(id)) {
        problems.push(`Command "${id}": use letters, digits, "_" or "-"`);
      }
      if (hook && !existsSync(resolve(configDir, '..', hook.script))) {
        problems.push(`Command "${id}": missing hook script ${hook.script}`);
      }
      const body = resolveDoc(doc, `Command "${id}"`, file)?.trim() ?? '';
      groupFiles.set(file, `${commandHead(frontmatter, hook)}${body}\n`);
    }
  }
  const showRefs = primary.toc?.refs ?? true;
  const refKeys = [...sources.keys()].filter(
    (key) => showRefs || listedRefs.has(key),
  );
  if (refKeys.length > 0) {
    sections.push(
      '## Reference files',
      refKeys
        .map((key) => `- ${link('root.md', target(key), target(key))}`)
        .join('\n'),
    );
  }

  const primaryPath = join(projectRoot, primary.path, primary.root);
  files.set(primaryPath, sections.join('\n\n') + '\n');
  for (const [from, text] of groupFiles) {
    files.set(join(projectRoot, primary.path, from), text);
  }
  for (const [from, text] of instructionFiles) {
    files.set(join(projectRoot, primary.path, from), text);
  }
  for (const [key, text] of sources) {
    files.set(
      join(projectRoot, primary.path, target(key)),
      text.replace(REF, (_, other: string) =>
        link(target(key), target(other), other),
      ),
    );
  }
  for (const { path, root } of others) {
    const file = join(projectRoot, path, root);
    const to = relative(dirname(file), primaryPath).replaceAll(BACKSLASH, '/');
    files.set(
      file,
      `Follow instructions here: [${basename(primaryPath)}](${to})\n`,
    );
  }

  const hooked = commands.flatMap(({ id, hook }) =>
    hook ? [commandHook(id, hook)] : [],
  );
  const settingsSources: SettingsSource[] = [
    ...(config.settings ? [{ from: 'config', settings: config.settings }] : []),
    ...(config.plugins ?? []).map(({ id, settings }) => ({
      from: `plugin "${id}"`,
      settings,
    })),
    ...(hooked.length > 0
      ? [
          {
            from: 'commands',
            settings: { hooks: { UserPromptExpansion: hooked } },
          },
        ]
      : []),
  ];
  if (settingsSources.length > 0) {
    const built = buildSettings(settingsSources, primary.path, projectRoot);
    problems.push(...built.problems);
    for (const [file, text] of built.files) files.set(file, text);
  }

  const rulePaths = new Map(
    [...unitTargets]
      .filter(([id]) => rules.some((rule) => rule.id === id))
      .map(([id, path]) => [
        id,
        posix.join(primary.path.replaceAll(BACKSLASH, '/'), path),
      ]),
  );

  return {
    files,
    outputDir: join(projectRoot, primary.path),
    problems,
    rulePaths,
  };
};
