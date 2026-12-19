import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_INDEX, IGNORED_APPS } from './registry.js';

const SUPABASE_PORT_LINE = /^\s*\w*port\s*=\s*\d+/;
const REPO_PORT_LITERAL =
  /(?:localhost|127\.0\.0\.1|0\.0\.0\.0):\d{4,5}|\bport\s*[:=]\s*\d{4,5}\b/i;
const TEXT_FILE = /\.(?:[cm]?[jt]sx?|json|toml|ya?ml|astro|mdx?)$/;
const SKIP = /(?:^|\/)(?:pnpm-lock\.yaml|decisions\/|packages\/ports\/)/;

const gitFiles = (root: string, ...pattern: string[]): string[] =>
  execFileSync('git', ['ls-files', ...pattern], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

const matchingLines = (file: string, content: string, re: RegExp): string[] =>
  content
    .split('\n')
    .flatMap((line, i) =>
      re.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [],
    );

export const unregisteredApps = (root: string): string[] =>
  readdirSync(join(root, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter(
      (name) =>
        !Object.hasOwn(APP_INDEX, name) &&
        !(IGNORED_APPS as readonly string[]).includes(name),
    );

export const supabaseLiterals = (file: string, content: string): string[] =>
  matchingLines(file, content, SUPABASE_PORT_LINE);

export const portLiterals = (root: string): string[] =>
  gitFiles(root)
    .filter((file) => TEXT_FILE.test(file) && !SKIP.test(file))
    .flatMap((file) => {
      try {
        return matchingLines(
          file,
          readFileSync(join(root, file), 'utf8'),
          REPO_PORT_LITERAL,
        );
      } catch {
        return [];
      }
    });

export const check = (root: string): string[] => [
  ...unregisteredApps(root).map((app) => `unregistered app: apps/${app}`),
  ...gitFiles(root, '*supabase/config.toml')
    .flatMap((toml) =>
      supabaseLiterals(toml, readFileSync(join(root, toml), 'utf8')),
    )
    .map((hit) => `supabase literal: ${hit}`),
  ...portLiterals(root).map((hit) => `port literal: ${hit}`),
];
