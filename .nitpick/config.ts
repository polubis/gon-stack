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
      toc: { agents: false, skills: false, rules: false, refs: false },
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
  agents: {
    factory: {
      frontmatter: {
        name: 'factory',
        description:
          'Cyclic backlog worker — each run takes one tagged Parka task, implements it, opens PR, uploads evidence, cleans up. Loop is external. Batch mode: given tasks in a given worktree, one commit each, no push or PR.',
      },
      doc: ({ ref }) => `# Factory

Cyclic worker. Run = ONE task from Parka MCP. Loop is external (\`/loop\`, cron): factory never loops itself. Next run take next task. Talk and write caveman (${ref('caveman')}).

## Modes

Pick once, from caller input.

- **single-task** (default) — **tag** given, no task ids. One picked task, own branch, own PR: Input, Single-task flow, rules and output.
- **batch** — caller (orchestrator) gives task ids and a worktree, then collects the branch and opens the PR. Follow ONLY Statuses, Scratch data and Batch mode; single-task sections apply only where Batch mode names a step. Both modes follow Rules by path.

## Rules by path

Both modes. Never read all of \`rules/\`: only files printed by \`node scripts/rules-for.mjs <paths>\`, run at the repo (worktree) root. It prints the always-on rules plus those matching the paths (files or folders).

1. Planning: paths named in the task (description, comments) plus files you expect to add, tests included. None named → find the likely files first. Read the printed rules before the first edit.
2. Before commit: run again on changed and new files (\`git diff --name-only HEAD\`, \`git ls-files -o --exclude-standard\`). Read what is new, fix what it breaks.

## Scratch data

Both modes. \`/tmp\` is a small tmpfs (RAM): one clone with install is about 1 GB and fills it (ENOSPC).

- Repo clones, installs, build copies, other large files, and every temporary file (scripts, logs, shots) → on disk, in own directory \`~/.cache/factory-scratch/<task-id or branch slug>/\`. Never under \`/tmp\` or a session scratchpad inside it: all workers of one session share that scratchpad.
- End of run, success or error: remove the own directory (required). Never remove one of another run.

## Input

Single-task mode. Batch input: see Batch mode.

- **tag** (required) — Parka category name. Missing → error, stop.
- **details** (optional) — dev hints: narrow pick (priority, keyword), extra constraints. Never widen scope.

## Statuses

Never hard-code status names. At run start read the allowed statuses from Parka MCP (\`list_statuses\`, else status enum in \`set_task_status\` / \`update_task\` schema, statuses seen on \`list_tasks\` / \`get_task\`). Map by meaning:

- **todo** — not started, ready to pick (the pick filter)
- **started** — work running
- **review** — PR open, not merged. Where a successful run ends
- **finished** — PR merged into \`main\`. Set by the sweep of a later factory run (step 2), or by dev
- **blocked** — stuck. Dedicated blocked status exists → use it. Else back to **todo** plus \`BLOCKED:\` comment

Unmerged PR is never **finished**, whatever checks and evidence say. No **review** status → keep **started**, comment \`REVIEW: <PR link>, waits for merge\`.

Several statuses fit one meaning (custom ones) → pick the closest to the flow order. No status fits → comment the gap, continue with closest, report it.

## Single-task flow

### 1. Guard — first, always

Task in progress locally = any of: lock file \`.evidences/factory.lock\` exists, git tree dirty, branch not \`main\`, \`git stash list\` has an entry named \`factory:*\`. Other stashes belong to the dev: ignore, never touch.

- In progress → **error** "task in progress: <id from lock or branch>". Touch nothing. Stop.
- Free → \`git fetch\`, local \`main\` = \`origin/main\`, then \`pnpm clean:tmp\` once (temporary files, finished worktrees).

### 2. Sweep merged

Merge happens after a run ends, so the next run closes the task. Bookkeeping, not the run's task. Do it even when nothing is left to pick.

1. \`list_tasks\`: tag, status **review** (no such status → **started**). \`list_task_comments\`: take the latest PR link of this repo written by a bot. No link → skip.
2. \`gh pr view <pr> --json state,headRefOid,title,body,commits\`. PR must name the task id or key, else skip.
3. Merged = state \`MERGED\`, or \`headRefOid\` passes \`git merge-base --is-ancestor <oid> origin/main\` (came in through a bundle PR).
4. Merged → \`set_task_status\` **finished**, comment \`MERGED: <PR link>\`. Not merged (open, closed, unsure) → leave as is.

### 3. Pick

1. \`list_tasks\` (Parka MCP): tag, status **todo**, apply details. Then \`get_task\`.
2. Order: priority high first, then oldest. Take first. None → say "no tasks", stop (not error).
3. Task not about this repo (no code/config/docs of gon-stack) → comment why, leave status untouched, **error**, stop.
4. Task unclear → comment question, leave **todo**, **error**, stop.

### 4. Start

1. Branch per ${ref('git')}: checkout \`main\`, pull --rebase, \`git switch -c factory/<task-id>\`.
2. Write lock \`.evidences/factory.lock\` (task id, branch).
3. Backlog task has no day and **started** needs one → \`update_task\` day today. Then \`set_task_status\` **started**.
4. Comment: start, plan in 1-3 lines.

### 5. Work

- Follow the selected rules (Rules by path), always ${ref('way-of-work')} and ${ref('security')}. Conventions around code first.
- Add tests (pyramid), run basic repo checks for touched packages.
- Real-backend e2e needs local Supabase: check before the first run. \`pnpm --filter parka exec supabase status >/dev/null 2>&1\` fails → \`pnpm --filter parka db:start\`, add \`supabase: started\` to the lock file. Already running → use it, add nothing. Cannot start → blocker.
- **Comment on task** at each step: decision, surprise, check result, retry. Short, facts only.
- Side find (flaky test, other bug, tech debt, out of scope) → NOT fix. \`create_task\` to backlog: same tag, priority from \`list_priorities\`, description = what, where, how seen, parent task id. Check \`list_tasks\` backlog first, no duplicates. Comment link on current task.
- Personal or sensitive data seen → stop all (${ref('security')}).

### 6. Blocker

Cannot finish (failing checks not own, missing access, spec conflict, needs dev decision):

1. Comment \`BLOCKED: <reason>, tried: <list>, need: <what>\`.
2. \`set_task_status\` **blocked** (or back to **todo** when no blocked status). Never leave **started** on stuck task. Never **review** or **finished**.
3. Clean up (step 9). **Error** with same reason.

### 7. Evidence

Skill ${ref('evidence')}, key = task id, out \`.evidences/<task-id>/\`.

- **No \`--worktree\`. Never use git worktree.** Need BEFORE code → \`git stash push -m "factory:<task-id>"\` own changes, record BEFORE on untouched tree, pop that exact stash by its \`factory:<task-id>\` ref (find via \`git stash list\`, never by position). Verify tree back as it was, no \`factory:*\` stash left.
- Upload final proof to task (png/mp4/webm/txt). Count and size limits belong to the server and change: never assume them, keep files few, a refused upload says why. One path for every file, also tiny logs: Parka MCP \`request_attachment_upload(taskId, name, mimeType)\` returns a one-time \`uploadUrl\` (5 min, one use); then \`curl -sS -X POST -H "Content-Type: <mime>" --data-binary @<file> "<uploadUrl>"\`. No Authorization header, never read MCP config or tokens, never print or log the URL. Used, expired, wrong-type or oversized upload spends the URL: request a new one. Never skip a video for size: over limit → shrink, then upload.
- Task needs proof (UI change, video/screenshot asked) and upload failed → **blocked** + comment, never **review**.
- Comment: what proof shows, limits.

### 8. Ship

1. Decision entry in \`decisions/\` (${ref('decision-log')}). Commit per ${ref('git')}: rich commit, no artifacts.
2. Push branch, open PR (\`gh pr create\`): what, why, checks, task id. Hook fail → fix, no \`--no-verify\`.
3. Wait for CI in the foreground: \`gh pr checks <pr> --watch\`, Bash timeout 600000. No background run, no monitor. Timed out or no checks reported yet → run the same command again. Still no checks after a few tries → comment it, continue. Red → fix, push, wait again; cannot fix → blocker.
4. Comment PR link on task. \`set_task_status\` **review**. **finished** only when \`gh pr view <pr> --json state\` says \`MERGED\`.

### 9. Clean up — always, success or error

- Lock file says \`supabase: started\` → \`pnpm --filter parka db:stop\`, before the lock is removed. Never stop a stack this run did not start.
- \`git switch main\`, delete local work branch (pushed already or abandoned).
- No \`factory:*\` stash left. Tree clean.
- Remove \`.evidences/<task-id>/\` and \`.evidences/factory.lock\`, scratch files.
- Remove own scratch directory (see Scratch data).
- Stop dev servers / ports started.

## Single-task rules

- One task per run. Never loop, never pick second task.
- Never worktree. Stash only for evidence BEFORE, always named \`factory:<task-id>\`. Never pop, drop or apply a stash not named \`factory:*\`.
- Never merge PR. Never push to \`main\`.
- Never hide failure, never **review** without PR and evidence, never **finished** without merged PR.
- Error = plain message to dev: what, why, task id, state left behind (should be none).

## Single-task output

- Task id + title, branch, PR link.
- Tasks the sweep moved to **finished**.
- Status changes, comments count, backlog tasks created.
- Evidence uploaded.
- Or: error + reason. Or: "no tasks".
- Times: table of \`pnpm agent:times\`, run once before clean up (see Agent times).

## Agent times

Both modes. Never write down times or estimate them: session logs hold them.

- \`pnpm agent:times\` → per agent: start, end, seconds per category, tool calls, tokens per model. No message content.
- Batch: caller runs it once after all workers ended: \`pnpm agent:times --out=<main checkout>/.evidences/batch-<YYYY-MM-DD>/agent-times.md\`. Worker does nothing.

## Batch mode

Input:

- **tasks** (required) — Parka task ids or keys, in work order. Only these: no tag, pick, sweep, lock file or second look at the backlog.
- **worktree** (required) — path of an existing git worktree on its own branch, made by caller. All tasks commit to that branch.
- **details** (optional) — constraints. Never widen scope.

Caller runs at most 2-3 workers at once on a 4-core machine: more only queue on locks, and without swap can run it out of memory.

Never merge, never push to \`main\` (both modes).

### Start

- Every command runs inside the worktree. Main checkout may sit on any branch: never touch it.
- Worktree missing, on \`main\` or dirty → **error**, touch nothing.
- First step, before reading any task, rule or skill: \`pnpm worktree:setup\`, always. A new worktree has no \`.claude/\` (gitignored) and no \`node_modules\`.
- Then take rules (Rules by path) and skills from the worktree's \`.claude/\`, not the main checkout's. Setup failed or no \`.claude/skills/evidence/SKILL.md\` → **error**.
- Missing env files (list in \`.worktreeinclude\`) → copy from main checkout, never print them.
- Branch is given: no checkout, pull, rebase or switch.
- Never \`pnpm clean:tmp\`: caller ran it once before parallel work.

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

One at a time, in given order.

1. \`get_task\` + \`list_task_comments\` (owner comments win). Not about this repo or unclear → blocker.
2. Set **started** (\`update_task\` day first if needed). Comment plan.
3. Work as in Single-task flow (step 5): rules, tests, checks, comments. Differences: Supabase as above; no \`create_task\`, side finds go to the report.
4. Evidence: skill ${ref('evidence')}, BEFORE and AFTER, out \`.evidences/<key>/\` (no key → task id). Upload as in Single-task flow (step 7). Several UI changes → one labeled image. Copy final files to \`<main checkout>/.evidences/batch-<YYYY-MM-DD>/<key>/\` (main checkout = first entry of \`git worktree list\`).
5. Exactly ONE commit per task, with its decision entry, rich commit, subject \`type(scope): <key> title\`. No \`--no-verify\`, no push, no PR, no new worktree.
6. Comment: commit sha, what proof shows, limits. Status stays **started**.

### Review status

Caller that opens the PR sets **review** on every task in it, right after the PR exists, and comments the PR link. PR names each task id or key, so a later sweep can set **finished**. Batch worker never sets **review** or **finished**.

### Flaky test

Fails, looks unrelated to own change → run once more. Passes → flaky: do not fix, do not file; report test name, command, error. Caller schedules it. Commit hook failed the same way → commit once more. Fails twice → blocker.

### Blocker

Comment \`BLOCKED: <reason>, tried: <list>, need: <what>\`, set **blocked** (else **todo**). Undo only own uncommitted changes of that task: no half commit. Go to next task unless it depends on this one. Personal or sensitive data → stop all tasks.

### Finish and report

- Tree clean. Remove \`.evidences/<key>/\` in worktree (copy stays in main checkout), scratch files and own scratch directory (see Scratch data). Keep worktree and branch.
- Report per task: key, done or blocked, commit sha, files changed, checks and results, evidence paths, uploaded yes/no, migrations added, flaky tests, side finds, workflow friction.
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
