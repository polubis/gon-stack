import { readdirSync } from 'node:fs';
import { config } from '@repo/nitpick/config';
import { decisionLog } from '@repo/nitpick/rules/decision-log';
import { mswBackendMocks } from '@repo/nitpick/rules/msw-backend-mocks';
import { supabaseErrorMapping } from '@repo/nitpick/rules/supabase-error-mapping';
import { richCommit } from '@repo/nitpick/rules/rich-commit';
import { statusLine } from '@repo/nitpick/plugins/statusline';

/** Every app is a decision scope, so a new app needs no edit here. */
const apps = readdirSync(new URL('../apps', import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

/** Globs, relative to the repo root, which decide when a rule loads. */
const markup = '**/*.{tsx,jsx,astro,css,html,mdx}';
const code = '**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs,astro}';
const unitTests = ['**/*.test.{ts,tsx,js,mjs}', '**/__tests__/**'];
const e2eTests = [
  '**/__e2e__/**',
  '**/*.spec.ts',
  '**/*e2e*',
  '**/playwright.config.ts',
  'packages/vibe-test/**',
];
const frontend =
  'apps/*/src/{components,core,layouts,libs,modules,pages,shared}/**';
const supabaseApps = 'apps/{parka,romantic-app,talent-orbit}/src';
const supabase = [
  '**/supabase/**',
  '**/*supabase*',
  `${supabaseApps}/server/**`,
  `${supabaseApps}/pages/api/**`,
  `${supabaseApps}/shared/data-sources/**`,
];

export default config({
  plugins: [statusLine({ limits: { daily: 20, weekly: 100 } })],
  output: [
    {
      path: '.claude',
      root: 'CLAUDE.md',
      toc: {
        agents: false,
        commands: false,
        skills: false,
        rules: false,
        refs: false,
      },
    },
  ],
  entry: {
    doc: ({ insert, ref }) => `# gon-stack \`.claude\`

Always use English for communication and every change (commits, PRs, task updates, code, docs), even when the input is Polish, unless the user explicitly asks for another language.

## Rules

- ${ref('git')}
- ${ref('way-of-work')}

${insert('project-map')}`,
  },
  settings: {
    mcp: {
      playwright: { command: 'npx', args: ['@playwright/mcp@latest'] },
      a11y: { command: 'npx', args: ['-y', 'a11y-mcp'] },
    },
    permissions: {
      allow: [
        'mcp__playwright__*',
        'mcp__a11y__*',
        'Bash(git checkout -b *)',
        'Bash(git switch -c *)',
        'Bash(git branch *)',
        'Bash(git add *)',
        'Bash(git commit *)',
        'Bash(git push -u origin changes-batch-*)',
        'Bash(git push origin changes-batch-*)',
        'Bash(git push -u origin factory/*)',
        'Bash(git push origin factory/*)',
      ],
    },
    attribution: { commit: '', pr: '' },
    worktree: { baseRef: 'head' },
  },
  commands: {
    iterate: {
      frontmatter: {
        description:
          'Apply small UI changes one by one with the dev: new branch, tests, before/after proof in chat. No commit unless asked.',
        'argument-hint': '[first change]',
      },
      doc: ({ ref }) => `# Iterate

Dev asks for one small change, you deliver it with proof, dev asks for the next. One chat, one branch.

First change: \`$ARGUMENTS\`. Empty: ask what to change.

## Start, once

1. \`pnpm clean:tmp\`.
2. New branch from fresh \`main\` (${ref('git')}). Dirty tree: ask first.

## Each change

1. Unclear: ask. Clear: start, no plan approval.
2. Read the rules of touched paths (${ref('way-of-work')}).
3. Capture BEFORE ahead of the first edit, with the ${ref('evidence')} skill, out \`.evidences/<key>/\` (no key: \`none\`).
4. Change only what was asked. Follow the code around. Side finds: report, do not fix.
5. Add or update tests. Run lint, type check and tests of modified modules.
6. Capture AFTER, same viewport and data.
   - Static look: one image, BEFORE and AFTER side by side.
   - Motion or interaction: BEFORE and AFTER videos. Check motion is really there: image mode turns it off.
7. Look at the proof yourself, then send the files in chat, not just paths.
8. Report: what changed, checks and results, what was not checked, decisions left to the dev.

## Message during work

- Correction of the current change: apply now.
- New change: finish and send proof of the current one, then start it. Never drop one.
- Its BEFORE includes all earlier changes.

## Commit and PR

Only when asked. Never merge, never push to \`main\`.

Asked for a PR: all changes of the chat go into it.

1. One commit is fine, with one decision entry (${ref('decision-log')}) covering all changes. Dev wants one per change: one entry each.
2. Rich commit (${ref('git')}). No proof files in it.
3. \`git fetch\`, rebase on \`origin/main\`, run checks again if it moved.
4. Push the branch, \`gh pr create\`: English, what changed per change, checks, what was not checked.
5. Send the PR link.

Stop only own processes, by PID. Personal or sensitive data seen: stop (${ref('security')}).
`,
    },
    'factory-batch': {
      frontmatter: {
        description:
          'Orchestrate factory workers over Parka tasks tagged Automatyzacja. One branch, one commit per task, one PR, telemetry and report.',
        'argument-hint': '[period=today] [max-tasks=10]',
      },
      hook: { script: 'scripts/batch-prepare.mjs' },
      doc: ({ ref }) => `# Factory Batch

You are the agents orchestrator. You plan, delegate, integrate and report. Workers implement, as described in [Worker](#worker).
Running this command authorizes: subagents, worktrees, commits, push of the batch branch, one PR, Parka status, comment and attachment writes. Never merge. Never push to \`main\`.

## Arguments

Raw: \`$ARGUMENTS\`

- **period** (default \`today\`): \`today\`, \`yesterday\`, \`week\` (Monday to today), \`month\`, \`YYYY-MM-DD\`, \`YYYY-MM-DD..YYYY-MM-DD\`, \`backlog\`.
- **max-tasks** (default \`10\`): positive integer. A lone integer is max-tasks.

Anything else: stop and ask. State the resolved dates and max before work.

## Rules

- Only the fetched tasks. No other work, no backlog sweep, no new tickets during the run.
- Checks, tests and feedback loops run only for modified modules.
- Verify with Playwright and the real local database.
- Every task has evidence made with the ${ref('evidence')} skill. Several UI changes go into one labeled image, one label per component or behavior.
- Blocker: launch nothing new, let running workers finish, stop, ask what to do.
- Personal or sensitive data seen: stop everything.
- English only. Talk and write caveman.

## 1. Prepare

A hook did it before you read this: clean tree, fresh \`main\`, \`clean:tmp\`, nitpick synced and checked, batch branch made. Its output gives the start time and the batch branch. No such output: stop and say so. Never run \`pnpm clean:tmp\` again.

## 2. Fetch

1. \`list_statuses\`. Map by meaning: todo, started, review, finished, blocked. Never hard-code custom names.
2. \`list_tasks\` with \`category: "Automatyzacja"\`, the todo status, \`from\`/\`to\` (or \`scope: "backlog"\`). Follow \`nextCursor\`.
3. Order: priority high first, then oldest. Keep the first max-tasks. List the skipped ones in the report.
4. No tasks: say so and stop.

## 3. Plan

Use titles and descriptions only.

1. Rate each task: complexity, collision risk (modules, shared files, global files, migrations, generated types, lockfile).
2. Similar work: one worker, several task ids, still one commit per task.
3. Independent work: parallel lanes, at most 3 workers at once.
4. Dependent or colliding work: queue it. It starts after its predecessor is on the batch branch.
5. Pick a model per worker: \`haiku\` only for a very explicit checklist or a simple task, else \`sonnet\`.
6. Print the plan: lane, task ids, model, order, reason. Continue without waiting.

## 4. Delegate

Per lane: \`git worktree add .claude/worktrees/<lane> -b <batch-branch>-<lane> <batch-branch>\`.

Per worker: \`Agent\` with \`subagent_type: "general-purpose"\`, \`model\` per plan, \`effort: "medium"\`. One worker, one worktree. Implementation choices belong to the worker.

Send this brief, filled in:

\`\`\`
You are a factory worker. Task ids: <ids, in order>. Worktree: <absolute path>.
First run \`pnpm worktree:setup\` in the worktree. Then read \`.claude/commands/factory-batch.md\` there and follow ONLY its section "Worker".
Constraints: <dependencies, files owned by other lanes, task-specific limits>
Requirements:
- Tests and checks only for modules you modify.
- Verify with Playwright scripts against the real local Supabase.
- Evidence via the evidence skill for every task, BEFORE and AFTER, uploaded to the task. Several UI changes: one labeled image.
- You update status, upload evidence and comment on the task yourself.
Report back: as in "Worker", Finish and report.

Parka tools. Load once: ToolSearch "select:mcp__parka__get_task,mcp__parka__list_task_comments,mcp__parka__list_statuses,mcp__parka__set_task_status,mcp__parka__update_task,mcp__parka__add_task_comment,mcp__parka__request_attachment_upload,mcp__parka__list_task_attachments"
- get_task(id)
- list_task_comments(taskId)
- list_statuses()
- set_task_status(id, status)   backlog task needs a day first
- update_task(id, day?, status?, ...)
- add_task_comment(taskId, body <= 3000 chars)
- request_attachment_upload(taskId, name, mimeType) -> one-time uploadUrl, 5 min
  curl -sS -X POST -H "Content-Type: <mime>" --data-binary @<file> "<uploadUrl>"
  No auth header. Never log the URL. Image <= 5 MB, video <= 20 MB, 15 files per task.
- list_task_attachments(taskId)
\`\`\`

## 5. Integrate

1. Worker done: check its commits (one per task, one decision entry each, no artifacts), status comment and \`list_task_attachments\`. Missing evidence: send it back with \`SendMessage\`.
2. \`git cherry-pick\` its commits onto the batch branch, in plan order. Conflict: abort, delegate the rebase to a worker.
3. Flaky test, reported by a worker or seen by you: delegate the fix as the next queued work to a worker on this branch, as its own commit. No ticket.
4. All lanes in: run checks for the modified modules once on the batch branch. Failure: delegate the fix.

## 6. PR

1. Push, \`gh pr create\`: what, why, checks, and every task with its full URL:
   - scheduled: \`https://parka.greenonsoftware.workers.dev/app/time/?date=<day>&modal=task-view:<id>\`
   - backlog: \`https://parka.greenonsoftware.workers.dev/app/time/?modal=task-view:<id>\`
2. Per task: set the review status (none: keep started), comment the PR link.
3. \`gh pr checks <pr> --watch\`. Red: delegate the fix, push, watch again.
4. Remove lane worktrees and lane branches, only after their commits are on the pushed branch. Final evidence stays in \`.evidences/batch-<YYYY-MM-DD>/\`.

## 7. Telemetry

For every subagent call, resumes and fix runs included. Run \`pnpm agent:times --out=.evidences/batch-<YYYY-MM-DD>/agent-times.md\` once, after all workers ended. It gives time per category, tool names, models and tokens per agent. Never write down times from memory.

1. Total execution time: wall clock from the start time, and summed worker time.
2. Work performed and its category.
3. Time per category.
4. Tools used, names only.
5. Cost per task: tokens by type and USD at API prices from the \`claude-api\` skill, marked as estimate. A worker with several tasks: split by commit times.

Missing data: write "not available", never guess. State whether orchestrator cost is included.

## 8. Report

- **Status map**: task (full URL), lane, model, commit, status, evidence.
- **Telemetry summary**: table per task, then totals.
- **Issues and blockers**.
- **Observations and recommendations**: workflow and stability, for this command and for the ecosystem.

## Tickets (only if asked after the report)

Category and day as the user says; default \`Automatyzacja\`, dated today, not backlog. Short and concise:

\`\`\`
# Title
## Description for human
## Why
## What
## Context
## DoD
## AC
## Steps to repro (bugs or similar)
\`\`\`

## Worker

For the subagents of step 4. The orchestrator does not follow it. Talk and write caveman (${ref('caveman')}). Only the given tasks, in the given order, all committed to the branch of the given worktree. Never merge, never push.

### Start

- Every command runs inside the worktree. Main checkout may sit on any branch: never touch it.
- Worktree missing, on \`main\` or dirty → **error**, touch nothing.
- First step, before reading any task, rule or skill: \`pnpm worktree:setup\`, always. A new worktree has no \`.claude/\` (gitignored) and no \`node_modules\`.
- Then take rules and skills from the worktree's \`.claude/\`, not the main checkout's. Setup failed or no \`.claude/skills/evidence/SKILL.md\` → **error**.
- Missing env files (list in \`.worktreeinclude\`) → copy from main checkout, never print them.
- Branch is given: no checkout, pull, rebase or switch.
- Never \`pnpm clean:tmp\`: the hook ran it once before parallel work.

### Rules by path

Never read all of \`rules/\`: only files printed by \`node scripts/rules-for.mjs <paths>\`, run at the worktree root. It prints the always-on rules plus those matching the paths (files or folders).

1. Planning: paths named in the task (description, comments) plus files you expect to add, tests included. None named → find the likely files first. Read the printed rules before the first edit.
2. Before commit: run again on changed and new files (\`git diff --name-only HEAD\`, \`git ls-files -o --exclude-standard\`). Read what is new, fix what it breaks.

### Scratch data

\`/tmp\` is a small tmpfs (RAM): one clone with install is about 1 GB and fills it (ENOSPC).

- Clones, installs, build copies, other large files, and every temporary file (scripts, logs, shots) → on disk, in own directory \`~/.cache/factory-scratch/<task-id or branch slug>/\`. Never under \`/tmp\` or a session scratchpad inside it: all workers of one session share that scratchpad.
- End of run, success or error: remove the own directory (required). Never remove one of another run.

### Shared machine

Parallel workers share one local Supabase, one git stash and the CPU. Build output and ports are per worktree.

Two locks, each held for that command only:

- **Worktree lock**: \`flock "$(git rev-parse --git-dir)/factory-worktree.lock" <cmd>\` around \`git commit\`, builds, dev or preview servers and chosen specs of Playwright without a database. Never waits for another worktree.
- **Shared lock**: \`flock "$(git rev-parse --git-common-dir)/factory-machine.lock" <cmd>\` only around database work (\`db:start\`, migrations, DB tests, type generation, real-backend E2E, any run which reads or writes local Supabase) and full test runs (\`test\` or \`test:e2e\` of a whole package or the repo), so they never overlap. Never around \`git commit\`: the hooks use no database and lock their one shared step (lint-staged stash) themselves. Caller names another shared lock file → use it.

- Command with both kinds (\`pnpm --filter parka test:e2e\` ends on the real backend) → shared lock.
- Other worktrees run at the same time on the same CPU: run Playwright with \`--workers=2\`.
- Servers use the worktree's own port (default of its e2e config), never a hand-picked one. Server starts and stops inside the same locked command. Stop only own processes, by PID. No Playwright MCP browser (shared): write Playwright scripts.
- Supabase running → use it. Needed and not running → \`db:start\` under shared lock, leave it running, report it. Never \`db:stop\`, never \`db:reset\`. Own migration → \`db:migration:up\`. Unknown extra migration = other worker's, leave it; generated types keep only own changes.
- Never \`git stash\`. Capture evidence BEFORE ahead of the first edit; missed → say so.
- Commit is slow: Bash timeout 600000. Moved to background → wait, never start a second one.

### Per task

1. \`get_task\` + \`list_task_comments\` (owner comments win). Not about this repo or unclear → blocker.
2. Set **started** (\`update_task\` day first if needed; names from \`list_statuses\`). Comment plan.
3. Work: follow the selected rules, always ${ref('way-of-work')} and ${ref('security')}. Conventions around code first. Add tests (pyramid), run basic repo checks for touched packages. Comment each decision, surprise, check result and retry: short, facts only. No \`create_task\`: side finds go to the report.
4. Evidence: skill ${ref('evidence')}, BEFORE and AFTER, out \`.evidences/<key>/\` (no key → task id). Several UI changes → one labeled image. Upload final proof to the task: new upload URL for every file and after any refusal, never skip a video for size (shrink it). Copy final files to \`<main checkout>/.evidences/batch-<YYYY-MM-DD>/<key>/\` (main checkout = first entry of \`git worktree list\`).
5. Exactly ONE commit per task, with its decision entry (${ref('decision-log')}), rich commit (${ref('git')}), subject \`type(scope): <key> title\`. No \`--no-verify\`, no push, no PR, no new worktree.
6. Comment: commit sha, what proof shows, limits. Status stays **started**: never set **review** or **finished**.

### Flaky test

Fails, looks unrelated to own change → run once more. Passes → flaky: do not fix, do not file; report test name, command, error. Orchestrator schedules it. Commit hook failed the same way → commit once more. Fails twice → blocker.

### Blocker

Comment \`BLOCKED: <reason>, tried: <list>, need: <what>\`, set **blocked** (none → open plus that comment). Undo only own uncommitted changes of that task: no half commit. Then stop and report, do not start the next task. Personal or sensitive data → stop at once.

### Finish and report

- Tree clean. Remove \`.evidences/<key>/\` in worktree (copy stays in main checkout), scratch files and own scratch directory. Keep worktree and branch.
- Report per task: key, done or blocked, commit sha, files changed, checks and results, evidence paths, uploaded yes/no, migrations added, flaky tests, side finds, workflow friction. No times: the orchestrator reads them from session logs.
`,
    },
  },
  skills: {
    'async-implement': { source: './skills/async-implement' },
    'black-box-tester': { source: './skills/black-box-tester' },
    caveman: { source: './skills/caveman' },
    'check-html': { source: './skills/check-html' },
    clarify: { source: './skills/clarify' },
    clone: { source: './skills/clone' },
    copyman: { source: './skills/copyman' },
    'do-memo': { source: './skills/do-memo' },
    'do-ui': { source: './skills/do-ui' },
    'document-module': { source: './skills/document-module' },
    'e2e-via-commands': { source: './skills/e2e-via-commands' },
    evidence: { source: './skills/evidence' },
    'feature-workflow': { source: './skills/feature-workflow' },
    gdpr: { source: './skills/gdpr' },
    'lesson-from-source': { source: './skills/lesson-from-source' },
    'loop-article-web': { source: './skills/loop-article-web' },
    'mp4-powerpoint': { source: './skills/mp4-powerpoint' },
    mti: { source: './skills/mti' },
    'plan-be': { source: './skills/plan-be' },
    'plan-db': { source: './skills/plan-db' },
    'plan-domain': { source: './skills/plan-domain' },
    'plan-fe': { source: './skills/plan-fe' },
    'plan-requirements': { source: './skills/plan-requirements' },
    'plan-ui': { source: './skills/plan-ui' },
    polaczek: { source: './skills/polaczek' },
    posty: { source: './skills/posty' },
    'react-best-practices': { source: './skills/react-best-practices' },
    sloth: { source: './skills/sloth' },
    'supabase-mate': { source: './skills/supabase-mate' },
    'supabase-postgres-best-practices': {
      source: './skills/supabase-postgres-best-practices',
    },
    'ui-component-craft': { source: './skills/ui-component-craft' },
    'ux-ui-designer': { source: './skills/ux-ui-designer' },
    'witch-doctor': { source: './skills/witch-doctor' },
  },
  refs: {
    'frontend-architecture': './references/frontend-architecture.md',
    'project-map': './references/project-map.md',
    'herdr-keyboard': './references/herdr-keyboard.md',
  },
  // No entry = always loaded: way-of-work, git (with decision-log and
  // rich-commit) and security, which must never depend on a path.
  paths: {
    accessibility: [markup],
    architecture: [frontend],
    astro: [
      '**/*.astro',
      '**/astro.config.{mjs,ts}',
      'packages/astro-config/**',
      'apps/*/src/{actions,pages,server}/**',
      'apps/*/src/middleware.ts',
    ],
    coding: [code],
    'e2e-testing': e2eTests,
    frontend: [frontend, 'apps/*/astro.config.{mjs,ts}'],
    'msw-backend-mocks': unitTests,
    react: [
      '**/*.{tsx,jsx}',
      'apps/*/src/{libs,modules,shared}/**/*.ts',
      'packages/{paker,react-kit,ui,uih}/src/**',
    ],
    styling: ['**/*.{css,tsx,jsx,astro}', 'packages/tailwind-config/**'],
    supabase,
    'supabase-error-mapping': supabase,
    testing: [
      ...unitTests,
      ...e2eTests,
      '**/vitest.config.ts',
      '**/supabase/tests/**',
      '.github/workflows/**',
      'turbo.json',
    ],
    typescript: [
      '**/*.{ts,tsx,mts,cts,astro}',
      '**/tsconfig*.json',
      'packages/typescript-config/**',
    ],
    ui: [markup],
    'unit-testing': unitTests,
    ux: [markup, 'apps/*/src/{modules,shared}/**'],
  },
  rules: {
    'way-of-work': {
      'way-of-work-caveman': {
        doc: ({ ref }) =>
          `For "document" creation and code comments use ${ref('caveman')}; same for communication.`,
      },
      'way-of-work-clean-tmp': {
        doc: 'Before starting work run `pnpm clean:tmp` once, before any parallel work. Subagents and batch workers never run it',
      },
      'way-of-work-worktree-setup': {
        doc: 'In a new git worktree run `pnpm worktree:setup` before any work: `.claude/` (rules, skills) is gitignored and missing until then',
      },
      'way-of-work-rules-for': {
        doc: 'Most rules load by path (`paths` frontmatter), not for shell edits or a sibling worktree. Before planning run `node scripts/rules-for.mjs <paths named in the task>`, before commit run it on the changed and new files, and read every printed rule not yet in context',
      },
      'way-of-work-conventions': {
        doc: 'During modification follow conventions/style around',
      },
      'way-of-work-evidence': {
        doc: ({ ref }) =>
          `After each work make evidence via ${ref('evidence')} skill`,
      },
      'way-of-work-tests': {
        doc: 'After each work add tests: e2e, unit, integration, whatever fits',
      },
    },
    git: {
      'decision-log': {
        ...decisionLog({
          scopes: [
            /^(repo|claude|nitpick)$/,
            new RegExp(`^(${[...apps, 'uih'].join('|')})(/[a-z][a-z0-9-]*)?$`),
          ],
        }),
        unlisted: false,
      },
      'rich-commit': { ...richCommit, unlisted: false },
      'git-no-artifacts': {
        doc: 'Never commit artifacts: videos, screenshots, recordings, logs, build/test output, scratch files',
      },
      'git-new-branch-from-main': {
        doc: 'Always do the work on a new branch created from fresh main: checkout main, pull --rebase with origin, then branch',
      },
    },
    testing: {
      'msw-backend-mocks': mswBackendMocks,
      'testing-black-box-aaa': {
        doc: 'Black Box/Arrange Act Assert organized',
      },
      'testing-no-implementation-details': {
        doc: 'No implementation details',
      },
      'testing-story-names': {
        doc: 'Short and "like user story" test names',
      },
      'testing-no-gherkin': { doc: 'No Gherkin' },
      'testing-behaviors': {
        doc: 'Test behaviors/not implementation',
      },
      'testing-ts-public-interface': {
        doc: 'Verify TypeScript behavior in tests for public interface',
      },
      'testing-no-internals': {
        doc: 'No internals testing, public behaviors only',
      },
      'testing-pyramid': { doc: 'Test pyramid' },
      'testing-ci-env': {
        doc: 'Test-only variables go in the `env` of the CI job or step which needs them, never the workflow-level `env`: that leaks into every job, unit tests included',
      },
    },
    accessibility: {
      'a11y-wcag': { doc: 'WCAG 2.2' },
      'a11y-aria': { doc: 'Aria attributes' },
      'a11y-keyboard': {
        doc: 'Full supported keyboard navigation',
      },
    },
    architecture: {
      'architecture-frontend': {
        doc: ({ file }) => `Use ${file('frontend-architecture')} for frontend`,
      },
    },
    astro: {
      'astro-backend-endpoints': {
        doc: 'Backend endpoints via builded-in adapaters and type-safe input/output validation',
      },
    },
    supabase: {
      'supabase-error-mapping': supabaseErrorMapping,
    },
    coding: {
      'coding-minimal-code': {
        doc: 'Turbo minimal code',
      },
      'coding-export-order': {
        doc: 'Inline exports in order public bottom/private top order',
      },
      'coding-no-barrel-export': {
        doc: 'Never barrel export',
      },
    },
    frontend: {
      'frontend-csr-ssr': {
        doc: 'When authentication required prefer `CSR`, otherwise `SSR/SSG`',
      },
    },
    react: {
      'react-context-react-kit': {
        doc: '`Context API` via `react-kit` utils',
      },
      'react-use-effect-event': {
        doc: '`useEffectEvent` instead of hacks',
      },
      'react-component-props': {
        doc: '`ComponentProps` for generic components def merging',
      },
      'react-no-custom-data-e2e': {
        doc: 'No custom `data-e2e` prop. Intead `ComponentProps` with already defined `data-e2e`',
      },
    },
    security: {
      'security-no-vulnerabilities': {
        doc: 'Zero known dependency vulnerabilities (`pnpm audit:check`, any severity, enforced in PR CI and by a daily run on `main`). Fix via update/version up, else `overrides`',
      },
      'security-sensitive-data': {
        doc: 'Yield and stop everything when any personal or sensitive data detected',
      },
    },
    styling: {
      'styling-no-raw-px': { doc: 'No raw `px`' },
      'styling-design-tokens': { doc: 'Design tokens' },
      'styling-no-direct-values': {
        doc: 'No direct colors/spacing/z-index/fonts',
      },
      'styling-theming-single-file': {
        doc: 'Theming in single app/lib file',
      },
      'styling-cn': { doc: '`cn` from `react-kit`' },
      'styling-z-index-scale': {
        doc: 'Z-index scale only in top of app `index.css` as tokens, low to high: raised, modal/dialog, popover/menu, toast, tooltip',
      },
      'styling-z-index-tokens': {
        doc: 'Use scale tokens everywhere (`z-(--z-toast)`), never raw `z-*` values',
      },
      'styling-toast-above-modals': {
        doc: 'Toast stays above modals, reachable, dismiss never closes modal',
      },
    },
    'unit-testing': {
      'unit-accessible-selectors': {
        doc: 'Accessible selectors',
      },
      'unit-no-e2e-selectors': {
        doc: 'Do not use `e2e` selectors',
      },
    },
    'e2e-testing': {
      'e2e-vibe-test': {
        doc: 'Done via `vibe-test` internal lib',
      },
      'e2e-unique-selectors': {
        doc: 'Unique type-safe selectors',
      },
      'e2e-selectors-per-module': {
        doc: 'Selectors per "module" and combined in single place',
      },
      'e2e-disable-animations': {
        doc: 'Disable animations/images when testing visuals',
      },
      'e2e-partial-selectors': {
        doc: 'Partial type-safe selectors for dynamic content `range:name:${string|number}`',
      },
    },
    typescript: {
      'ts-strict': { doc: 'Type-safe & Strict' },
      'ts-exhaustive': {
        doc: 'Exh checking and disc property',
      },
    },
    ui: {
      'ui-mobile-first': { doc: 'Mobile first & RWD' },
      'ui-dark-mode': { doc: 'Dark mode supported' },
      'ui-a11y-customization': {
        doc: 'Accessibility customization supported',
      },
      'ui-breakpoints': {
        doc: 'Breakpoints supported in px: `320, 480, 640, 768, 1024, 1280, 1440, 1920`',
      },
      'ui-icons': { doc: 'Icons via `lucide-react`' },
      'ui-scroll-gap': {
        doc: 'Scrollable lists keep a proper gap between items and scrollbar',
      },
      'ui-dashboard-centered': {
        doc: "Dashboard UI's with side panel should have all content centered in x-axis",
      },
      'ui-no-overlap': {
        doc: 'No button/input/controls text overlap',
      },
      'ui-no-stacked-spacing': {
        doc: 'Conditional branches must not stack padding, margin, or offset - keep spacing on the stable wrapper only',
      },
    },
    ux: {
      'ux-error-pattern': {
        doc: 'Proper errors display with pattern: `icon:title:tech-code:description:retry-option:back-option`',
      },
      'ux-skeleton': {
        doc: 'Skeleton when loading app/modules/features that mimics current layout',
      },
      'ux-spinner': {
        doc: 'Spinner in less important places, f.e: search inputs, button indicator',
      },
      'ux-optimistic-ui': {
        doc: 'Optimistic UI and toasts when create/update/delete happens',
      },
      'ux-no-data-hide': {
        doc: 'No data hide during reload, filters change. In that case loading banner',
      },
      'ux-no-jumping': { doc: 'No jumping UI' },
      'ux-delete-confirmation': {
        doc: 'Delete via confirmation',
      },
      'ux-no-results-message': {
        doc: 'When filters applied and no data include normalized filters in message. F.e: `No results for "phrase"`',
      },
      'ux-no-duplicates': {
        doc: 'No needless duplicates on screen: same info/control shown once. F.e: no preview card repeating what fields already show',
      },
      'ux-view-animation': {
        doc: 'Each view entry is smoothly animated as a whole (fade + slight slide), disabled with `motion-reduce`',
      },
      'ux-error-toast': {
        doc: 'Error toasts follow pattern: `title:tech-code:description:close-option:retry-option`. Success toasts stay a plain message',
      },
      'ux-modal-stack': {
        doc: 'Opening a modal over another stacks it on top: previous stays mounted underneath, never closed/replaced',
      },
      'ux-modal-url': {
        doc: 'Open modals live in URL query params (stack order kept): deep link/reload restores the stack, Back closes only the topmost',
      },
      'ux-modal-footer': {
        doc: 'Modal footer (actions) is always sticky to the bottom edge: solid-color background for contrast, soft gradient fade only on its top edge so content scrolls under it smoothly. One shared component, no per-modal copies',
      },
      'ux-input-clear': {
        doc: 'Every text input (text/email/password/search/tel/url) has an "x" icon button (`lucide-react`) clearing it; click focuses the input. Shown only when value present. Not on select, number, date',
      },
      'ux-empty-state': {
        doc: 'Proper empty states display with pattern: `icon:title:description:primary-action`',
      },
      'ux-required-mark': {
        doc: 'Form labels of required fields get a red asterisk (aria-hidden, `Field required`); optional fields get none',
      },
      'ux-metadata-management': {
        doc: 'Metadata (category, priority, tag, catalog, status) managed same way in every module: one list modal titled with plural noun (`Kategorie`, `Priorytety`) with full add/edit/delete. "Dodaj" menu opens that list, never the create form. Each form with metadata picker shows shared `ManageLink` ("Zarządzaj", `aria-label` names entity) opening the list stacked over the form. No per-picker "Nowy"/"Nowa" shortcut',
      },
      'ux-change-transitions': {
        doc: 'Every create/update/delete shows a transition on the changed item: create fades + slides in, update flashes a brief highlight, delete fades + slides out and neighbours glide into the gap. All disabled with `motion-reduce`, no jumping UI',
      },
      'ux-change-reveal': {
        doc: 'After create/edit of a list item the user is scrolled to it first; only once scrolling settled, flash animation and effect sound start together. One shared mechanism (`list-changes` row `ref` + sound cue), every editable listing uses it, no per-module scroll/flash/sound code. Disabled with `motion-reduce`',
      },
    },
  },
});
