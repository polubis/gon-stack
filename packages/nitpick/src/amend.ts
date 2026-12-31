import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

type Process = { parent: number; argv: string[] };
type ReadProcess = (pid: number) => Promise<Process>;

// git accepts any unique prefix of a long option
const AMEND = /^--am(e(nd?)?)?$/;
const MESSAGE = /^(-[a-z]*m|--message)$/;

const readProc: ReadProcess = async (pid) => {
  const stat = await readFile(`/proc/${pid}/stat`, 'utf8');
  const cmdline = await readFile(`/proc/${pid}/cmdline`, 'utf8');
  return {
    // "pid (comm) state ppid ...", comm may hold spaces and ")"
    parent: Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]),
    argv: cmdline.split('\0').filter(Boolean),
  };
};

const hasAmendFlag = (args: string[]): boolean => {
  const end = args.indexOf('--');
  return args
    .slice(0, end === -1 ? args.length : end)
    .some(
      (arg, index) => AMEND.test(arg) && !MESSAGE.test(args[index - 1] ?? ''),
    );
};

/**
 * True inside a hook of `git commit --amend`: git tells hooks nothing, so the
 * flag is read from the closest `git` ancestor. Without `/proc` it is false,
 * which keeps the strict new-commit check.
 */
export const isAmending = async (
  pid: number = process.ppid,
  read: ReadProcess = readProc,
): Promise<boolean> => {
  for (let current = pid; current > 1;) {
    const found = await read(current).catch(() => null);
    if (!found) return false;
    const [command = '', ...args] = found.argv;
    if (basename(command) === 'git') return hasAmendFlag(args);
    current = found.parent;
  }
  return false;
};
