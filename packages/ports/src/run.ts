import { spawnSync } from 'node:child_process';
import { check } from './check.js';
import { isApp, ownerOf, supabaseEnv } from './ports.js';

const USAGE =
  'Usage: ports who <port> | ports check | ports run <app> <cmd...>';

export const run = (args: string[], cwd: string): number => {
  const [command, ...rest] = args;

  if (command === 'who') {
    const port = Number(rest[0]);
    if (!Number.isInteger(port)) {
      console.error(USAGE);
      return 2;
    }
    const owner = ownerOf(port);
    console.log(owner ? `${owner.app} ${owner.role}` : 'unregistered');
    return owner ? 0 : 1;
  }

  if (command === 'check') {
    const problems = check(cwd);
    for (const problem of problems) console.log(problem);
    console.log(problems.length ? `${problems.length} problem(s)` : 'ok');
    return problems.length ? 1 : 0;
  }

  if (command === 'run') {
    const [app, cmd, ...cmdArgs] = rest;
    if (!app || !isApp(app) || !cmd) {
      console.error(USAGE);
      return 2;
    }
    const result = spawnSync(cmd, cmdArgs, {
      cwd,
      stdio: 'inherit',
      env: { ...process.env, ...supabaseEnv(app) },
    });
    return result.status ?? 1;
  }

  console.error(USAGE);
  return 2;
};
