import { execFile } from 'node:child_process';
import { chmod, readFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { commit, git, initRepo, tempDir, writeFiles } from './support.js';

const hook = join(import.meta.dirname, '../../../..', '.husky', 'pre-commit');

/** `pnpm` which only logs when each hook step starts and ends. */
const PNPM = `#!/bin/sh
case "$1" in
  ci:format) time=0.5 ;;
  ci:affected) time=2 ;;
  *) exit 0 ;;
esac
echo "$1 in" >> "$LOG"
sleep $time
echo "$1 out" >> "$LOG"
`;

// a hook runs tests with GIT_DIR set, which would aim git at the real repository
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);

describe.runIf(process.platform === 'linux')(
  'Pre-commit hook works when',
  () => {
    it('two worktrees commit at once: stash step in turn, checks together', async () => {
      const root = await tempDir();
      const main = join(root, 'main');
      const log = join(root, 'log');
      await writeFiles(root, { 'bin/pnpm': PNPM, 'main/a': 'a' });
      await chmod(join(root, 'bin/pnpm'), 0o755);
      initRepo(main);
      commit(main, 'init');
      git(main, 'worktree', 'add', '-q', join(root, 'linked'));
      const path = `${join(root, 'bin')}${delimiter}${env['PATH']}`;

      await Promise.all(
        [main, join(root, 'linked')].map((cwd) =>
          promisify(execFile)('sh', ['-e', hook], {
            cwd,
            env: { ...env, PATH: path, LOG: log },
          }),
        ),
      );

      const events = (await readFile(log, 'utf8')).trim().split('\n');
      const of = (step: string) =>
        events
          .filter((event) => event.startsWith(step))
          .map((event) => event.split(' ')[1]);
      expect(of('ci:format')).toEqual(['in', 'out', 'in', 'out']);
      expect(of('ci:affected')).toEqual(['in', 'in', 'out', 'out']);
    }, 20_000);
  },
);
