# @repo/nitpick

Keeps AI rules documentation in sync with the code, and runs project checks from the same rule definitions. Config lives in `.nitpick/config.ts`.

## Pruning

Nitpick owns only `rules/`, `agents/`, `commands/`, `references/` and `skills/` (recursively) under the first `output` path. `--sync` deletes every file there that is not generated and then removes empty directories; `--check` reports each as `[sync] <path> is stale, run pnpm nitpick:sync` (exit 1). Everything else in the output dir (root file, `settings.json`, `settings.local.json`, any other file or dir) is never touched. No pruning when the output path is the project root or outside it. Extra `output` entries are unaffected.

## Status

Implemented:

- `--sync` and `--check` (default) modes, exit codes 0/1/2/3
- Docs output (default `.ai/AGENTS.md`)
- `refs` with `file()` and `{{ref:key}}` inside ref files; typed `ref()` between rules and agents
- Config validation: missing file, self reference, unknown ref, cycle, duplicate rule `id`
- Check snapshot: `files`, `readText`, `git`, `meta`
- Per-rule `include` / `exclude`
- Typed `doc` forms: string, `{ file }`, or callback with `ref` / `file` / `insert`
- Ready-made rules: `richCommit`, `decisionLog`, `mswBackendMocks`, `supabaseErrorMapping`
- `skills`: directory trees authored in `.nitpick/`, synced byte for byte (binary safe) to `<path>/skills/<id>/`
- Claude Code settings: `settings` option generates `settings.json` / `settings.local.json` and `.mcp.json`
- Plugins: `plugins` option merges built-in or custom settings contributions into the generated settings files
- Built-in `statusLine` plugin: Claude Code status line with model and context gauge, daily cost and limit shares

Covered by tests: 100% statements, branches, functions and lines (enforced by `test:coverage`; both bins included).

Not wired yet:

- nitpick is not called from `.husky` hooks or GitHub workflows.

## Rules

Rules live under `rules.<group>.<id>`. Group = key, id = key, nothing else to author.

- `doc`: see [Doc forms](#doc-forms). A `{ file }` doc is written to `<path>/rules/<id>.md` and linked as `N. [id](id.md)`; string and callback docs are inlined in the group file.
- `run`: optional check script (was `check`). Gets `CheckContext`. Needs `fix`.
- `fix`: text after the problems of the rule (`Fix: ...`). Required with `run`.
- `include` / `exclude`: globs (`path.matchesGlob`) filtering `files` passed to `run`.
- Group files: rules of one group go to `<path>/rules/<group>.md`, groups in order of first key. Group name: letters, digits, `_`, `-`; must not equal a rule id with file doc.
- Ids unique across all groups, agents and skills. Duplicate = `config()` throws `Duplicate unit id "x"`; raw configs get `Duplicate id "x"` from verification (exit 3).
- Rules run in config order.

## Configuration

```ts
// .nitpick/config.ts
import { config } from '@repo/nitpick/config';
import { richCommit } from '@repo/nitpick/rules/rich-commit';

export default config({
  output: [{ path: '.claude', root: 'CLAUDE.md' }], // default: [{ path: '.ai', root: 'AGENTS.md' }]
  entry: { doc: ({ header, ref }) => `${header}\n\n${ref('react-hooks')}` },
  settings: { permissions: { allow: ['Bash(pnpm test:*)'] } },
  rules: {
    git: { 'rich-commit': richCommit },
    react: {
      'react-hooks': {
        include: ['apps/*/src/**/*.tsx'],
        doc: ({ ref, file }) =>
          `Follow ${file('react-state')}, then ${ref('rich-commit')}.`,
        run: ({ files, readText, report }) => report('message'), // exit 1
        fix: 'How to correct it, with an example',
      },
    },
  },
  agents: {
    repo: { doc: 'Repo agent' },
    claude: {
      doc: ({ ref }) => `Use ${ref('repo')} and ${ref('react-hooks')}`,
    },
  },
  skills: { evidence: { source: './skills/evidence' } },
  refs: { 'react-state': './knowledge/react/state.md' },
});
```

- Ids come from keys. `ref(id)` takes the union of all rule, agent and skill ids (typo = compile error). `file(key)` takes the union of `refs` keys. Inferred, no manual generics.
- `ref(id)` links to the file that documents the unit (group file, rule file or `agents/<id>.md`). It never inlines, so cycles are harmless and cannot hang.
- Unknown or extra fields, missing `doc`, `run` on an agent, `run` without `fix`: compile errors.
- `entry.doc` replaces header and intro of the root file (`header` = `# Information for AI`).
- `agents`: each writes `<path>/agents/<id>.md` and is listed under `## Agent files` in the root. Optional `frontmatter: Record<string, string>` renders as a `---` block before the doc. No `run`. Agent ids are typed even when every agent `doc` is a callback.
- `skills`: id -> `{ source }`, a directory relative to `.nitpick/`. The whole tree is written to `<path>/skills/<id>/` (same relative paths, listed under `## Skill files` in the root). `ref(id)` links to `skills/<id>/SKILL.md`. Config error (exit 3): missing directory, no `SKILL.md`, `SKILL.md` frontmatter without `name` or `description`, `name` different from the id, id shared with a rule or agent. Files ending in `.md` are CRLF normalized to LF (also for `--check`); every other file is copied as raw bytes and `--check` compares bytes.
- `commands`: id -> slash command, written to `<path>/commands/<id>.md` and run as `/<id>`. `doc` takes the same forms as for agents; `frontmatter` is typed (`description` required, `argument-hint`, `allowed-tools`, `model`). Optional `hook: { script, timeout? }` runs `node <script>` when the user types the command: nitpick adds a `UserPromptExpansion` hook (matcher `^<id>$`, timeout in seconds, default 600) to `settings.json` and marks the command `disable-model-invocation`, because a model call would skip the hook. The script's stdout reaches the model, exit 2 blocks the command and shows stderr. Config error (exit 3): missing script, id with other characters than letters, digits, `_`, `-`. A `hooks` key in `settings` or a plugin clashes with command hooks.
- `refs`: id -> markdown file (relative to `.nitpick/`), written to `<path>/references/<key>.md`; `{{ref:key}}` links inside files; missing file, self ref, unknown ref, cycle = config error.
- `paths`: rule group or file rule id -> globs relative to the project root. The rule file gets Claude Code `paths` frontmatter and loads only when a matching file is read or edited; no entry = loaded at launch. `scripts/rules-for.mjs <paths>` prints the rule files for given paths. Key without a rule file of its own = config error.
- Rule `refs`: a rule may carry its own `refs` (same shape). They are merged into the config `refs` automatically; same key with a different file = config error.

### Docs

Without `entry` the root docs start with `# Information for AI`. `entry.doc` replaces the head only.

- Group file title comes from the group key: split on `-`, words capitalized (`unit-testing` -> `Unit Testing`).

### Doc forms

Same for rules, agents and `entry`:

- `string`: used as is.
- `{ file: './path.md' }`: content of the file, CRLF normalized to LF, `{{ref:key}}` replaced by links to `refs` keys. Missing file = verification problem (exit 3).
- `(ctx) => string`: `ctx` has `ref(id)` (rule or agent id), `file(key)` (`refs` key) and `insert(key)` (`refs` key). `entry` also gets `header`.
- `insert(key)` inlines the content of the `refs` file at generation time (trimmed, CRLF normalized, `{{ref:key}}` replaced); `file(key)` only links it. Missing file = verification problem (exit 3) and an empty string is inlined.
- Base of every path (`doc` files, `refs`): the `.nitpick/` directory; absolute paths allowed.

### Output

- With `settings`, `<name>` is written under the first `output` entry; `.mcp.json` goes to the project root. Other entries are unaffected. `--check` reports them as `[sync] <path> is out of date, run pnpm nitpick:sync`.
- The first `output` entry gets the full docs: `<path>/<root>` (root docs), `<path>/rules/<id>.md` (file instructions) and `<path>/references/<key>.md` (knowledge). Every next entry is a single file with `Follow instructions here: [<first root>](<relative path>)`.
- `ref(id)` / `file(key)` in `doc` become markdown links relative to the file that holds them. Unknown id or key is a config error.
- `{{ref:key}}` in a knowledge file becomes a link relative to that file.
- Source paths in `refs` are relative to `.nitpick/`. `output.path` and globs are relative to the project root.

### Settings

Optional top-level `settings` (inline object only) generates Claude Code settings.

- `name`: `settings.json` (default) or `settings.local.json`. Other value is a config error.
- `permissions`, `hooks`, `env` are typed; any other key passes through unchanged.
- `mcp`: `Record<name, McpServer>`. Stdio `{ command, args?, env? }` or remote `{ type: 'http' | 'sse', url, headers? }`. Empty server name is a config error.
- `name` and `mcp` are not emitted into the settings JSON. When `mcp` has servers, `.mcp.json` (`{ "mcpServers": {...} }`) is written at the project root and `enabledMcpjsonServers: [names]` is added to the settings file, because Claude Code reads project MCP servers from `.mcp.json`.
- Secret heuristic (config error, exit 3) for `env` values and MCP `env` / `headers` values: a value without `${VAR}` (or `${VAR:-default}`) expansion is rejected when its key matches `token|secret|key|password|passwd|auth|credential|bearer` (case-insensitive) or the value looks like a token (optional `Bearer ` plus 20+ chars of `[A-Za-z0-9_-./+=]`).
- Output: deterministic JSON (2-space indent, trailing newline, key order as in config).

### CheckContext

| Field                       | Description                                                                                                                                                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `files`                     | Files from `git ls-files --cached --others --exclude-standard`, sorted, without tracked files deleted from disk, filtered by the rule's `include` / `exclude`. Globs follow `path.matchesGlob`, so `**` does not enter dot folders: use `.ai/**` explicitly |
| `readText(file)`            | Reads UTF-8 text (path relative to project root), cached per run                                                                                                                                                                                            |
| `git.commitMessages`        | Last commit by default; `--commit-msg <file>` uses file content; `--range <a..b>` uses commits in range (invalid range = exit 2)                                                                                                                            |
| `git.stagedAddedFiles`      | Files newly added to the index (`git diff --cached --diff-filter=A`), sorted, filtered by the rule's `include` / `exclude`. Git rename detection applies: a moved file that was rewritten a lot is reported as added                                        |
| `git.stagedFiles`           | All files changed in the index (`git diff --cached --name-only`), same sorting and filtering                                                                                                                                                                |
| `git.lastCommitMessages(n)` | Last `n` commit messages                                                                                                                                                                                                                                    |
| `report(message)`           | Reports a problem as `[ruleId] message`                                                                                                                                                                                                                     |
| `meta`                      | `{ ruleId, projectRoot }`                                                                                                                                                                                                                                   |

## CLI

```text
nitpick [--sync | --check] [--commit-msg <file>] [--range <a..b>] [--pre-commit]
```

Root scripts:

```json
{
  "nitpick": "nitpick",
  "nitpick:build": "turbo run build --filter=@repo/nitpick --ui=stream",
  "nitpick:sync": "pnpm nitpick:build && pnpm nitpick --sync",
  "nitpick:check": "pnpm nitpick:build && pnpm nitpick --check"
}
```

The CLI runs from `dist`, so `nitpick:sync` / `nitpick:check` build the package first. A bare `pnpm nitpick` does not: its output can be stale.

- Loads `<cwd>/.nitpick/config.ts`.
- `--sync`: validates config, writes docs and knowledge files. Does not run `check`.
- `--check` (default): reports generated files that differ from disk (`[sync] ... is out of date, run pnpm nitpick:sync`), then runs each rule's `check`. Writes nothing.
- `--sync` together with `--check` is a usage error.
- `--pre-commit`: checks docs sync and stale files like `--check`, so stale docs fail before the long hook steps, but runs only the `preCommit` part of rules (no commit message yet). `decisionLog` validates the staged entry there and leaves the missing-entry report to `commit-msg`.

| Exit | Meaning                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------- |
| 0    | OK                                                                                                             |
| 1    | Problems: outdated files, `report` from a `check`, or a `check` that threw (`[id] check failed: ...`)          |
| 2    | Usage error or unreadable input (bad flags, missing `--commit-msg` file, invalid `--range`, no git repository) |
| 3    | Config error (import failure, validation, refs)                                                                |

When a rule reports problems, `--check` prints them as `[id] message`, then guidance for an LLM, once per failing rule:

```text
[rich-commit] Footer, trailer, reference or credit not allowed, found "Refs: #1"
Violated rule: rich-commit. Read .ai/rules/rich-commit.md
Fix: Rewrite the commit message as ...
```

The path is the rule file (`<path>/rules/<id>.md`) for a `{ file }` doc, otherwise the group file (`<path>/rules/<group>.md`). `Fix:` is the rule `fix` text.

Where to run it (commit hook, pre-push, CI) is up to the consumer.

## `richCommit` rule

Id `rich-commit`. Its instruction lives in the library (`src/rules/rich-commit.md`, next to the rule; `.md` files in `src/rules` are copied to `dist` on build) and is generated as `rules/rich-commit.md`. Validates `git.commitMessages`:

- Subject `type(scope)!: title`; types: `feat fix docs style refactor perf test build ci chore revert`; scope required.
- Blank line after the subject.
- Body contains at least one `- ` change list item.
- Body is only a `- ` list (nested ` -` items allowed). Nothing may follow it: no blank lines, prose, footers, `Key: value` trailers, references (`Refs`, `Fixes`, `Closes`), `Co-authored-by`, `Signed-off-by` or AI credits.

## `decisionLog` rule

Factory `decisionLog({ scopes })`, id `decision-log`, group `general`. Rule file `rules/decision-log.md` (`src/rules/decision-log.md`) follows `{{ref:decision-log-template}}`. The rule registers that ref itself through its `refs` field (`src/rules/decision-log-template.md`, written to `references/decision-log-template.md`), so config needs no manual `refs` entry. `scopes`: regexes a `scope` must match (see `.nitpick/config.ts`). Validates `git.stagedAddedFiles` / `git.stagedFiles` (works with `--commit-msg`, i.e. in the `commit-msg` hook). Inside `git commit --amend` the staged files are read against `HEAD^`, so the amended commit's own entry counts. The flag is read from the `git` process in `/proc` (Linux); elsewhere, and through an alias that hides `--amend`, an amend is checked like a new commit:

- Exactly one newly staged file `decisions/NNNN-<scope-prefix>-<verb>-<object>.md`. New files under any `__log__/` are reported as wrong location. A commit that only touches `decisions/` files (moves, edits) needs no new entry.
- Name: `NNNN` = max existing + 1, slug `[a-z0-9-]` 8-60 chars, starts with the first `scope` segment, then a verb from the allow-list (`VERBS` in the rule), then an object.
- Frontmatter (strict flat YAML subset: `key: value`, inline `[a, b]` or `- a` lists, plain or double-quoted scalars; no external parser, the rule needs nothing more): required `ticket` (`none` or `ABC-123`), `scope`, `summary` (10-70 chars), `why` (10-200 chars); optional `date`, `supersedes` (existing `NNNN`), `tags` (kebab-case), `models`, `inputTokens`, `outTokens`, `cost`, `workTimeInMinutes`. Unknown or duplicate keys fail.
- Body: 1-40 lines, each a `- ` item of max 240 chars, nested by 2 spaces (one level deeper at most). No heading, prose, code fence, blank line or empty bullet.
- Git rename detection: a `__log__` -> `decisions/` move whose content was rewritten a lot is reported by git as added file. Move first with unchanged content (pure rename, no entry needed), then edit in a second commit.

## Flow

```mermaid
flowchart TD
    CLI["nitpick --sync / --check"] --> C["Load .nitpick/config.ts"]
    C --> V["Build docs: refs, validation, instruction"]
    V -->|problems| E3["exit 3"]
    V --> M{"Mode"}
    M -->|--sync| W["Write files"]
    M -->|--check| D["Compare files with expected"]
    D --> S["Snapshot: files, git"]
    S --> K["Per rule: include/exclude filter + check"]
    K --> R["exit 0 / 1"]
```

The engine gives repeatable input and stable result order. A `check` must avoid depending on time and network if its result is to stay deterministic.

### Plugins

`plugins` is a list of `{ id, settings }`. Each plugin's `settings` is merged with the `settings` option. A plugin sets its own `name` (default `settings.json`), so it can write into `settings.local.json`. A key set twice (config and plugin, or two plugins) is a config error. Plugin ids are unique (`Duplicate plugin "x"`).

```ts
import { statusLine } from '@repo/nitpick/plugins/statusline';

export default config({
  plugins: [statusLine({ limits: { daily: 20, weekly: 100 } })],
  // ...
});
```

#### `statusLine` plugin

Built-in. Writes `statusLine` into `settings.local.json`. The command holds an absolute path to the compiled `dist/plugins/statusline-bin.js`, so the file stays per machine. Run `nitpick --sync` after each build of the package. Output, one line:

```text
Haiku 5.5 ◔ 43% | $3.96/1.2M | td 20%/1.2M | wk 66%/3.1M
```

- Model name and context gauge: `○ ◔ ◑ ◕ ●` by quarter of the window, with percent of the window taken. Green up to 50%, yellow up to 60%, red above. `n/a` when the window size is unknown. Read from Claude Code stdin (`context_window`).
- Daily cost in dollars and daily tokens in millions. Cost from `~/.claude/projects/**/*.jsonl` (`cost-state` counters, attributed to the last message timestamp before each). Tokens are input + output, each message id counted once.
- `td`: share of the daily limit used (cost / limit), and daily tokens in millions. `wk`: the same for the rolling last 7 local days.
- Limits are USD and optional. Without a limit the share shows `-`. Limits are not read from the plan; set them yourself.
- Scan is incremental: `~/.claude/cache/nitpick-statusline.json` keeps a byte offset per transcript. First run on a large history can take a few seconds.
- Never fails the bar: unreadable usage shows `usage n/a`; a crash prints `statusline unavailable`. Exit 0.

## Package

- Imports: `@repo/nitpick/<module>` (`config`, `rules/rich-commit`), exported from `dist`.
- Bin: `nitpick` (`dist/cli.js`).
- Scripts: `build`, `dev`, `check-types`, `lint`, `test`, `test:coverage`.
