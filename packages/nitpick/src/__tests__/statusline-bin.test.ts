import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tempDir, writeFiles } from './support.js';

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const SESSION = JSON.stringify({
  model: { display_name: 'Haiku 5.5' },
  context_window: { context_window_size: 100, used_percentage: 10 },
});

const { argv, stdin } = process;
const useStdin = (value: unknown) =>
  Object.defineProperty(process, 'stdin', { configurable: true, value });

let home: string;
beforeEach(async () => {
  home = await tempDir();
  vi.stubEnv('HOME', home);
  vi.stubEnv('USERPROFILE', home);
});
afterEach(() => {
  process.argv = argv;
  useStdin(stdin);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/** Imports the bin as Claude Code starts it and gives the printed line. */
const statusLine = async (input: string | null, ...args: string[]) => {
  vi.resetModules();
  process.argv = ['node', 'statusline-bin', ...args];
  useStdin(
    input === null ? { isTTY: true } : Readable.from(input ? [input] : []),
  );
  let printed = '';
  const write = vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
    printed += String(text);
    return true;
  });
  await import('../plugins/statusline-bin.js');
  write.mockRestore();
  return printed.replace(ANSI, '');
};

const spent = (cost: number) => {
  const timestamp = new Date().toISOString();
  return writeFiles(home, {
    '.claude/projects/p/s.jsonl': `${JSON.stringify({ timestamp })}\n{"type":"cost-state","totalCostUSD":${cost}}\n`,
  });
};

describe('Status line command works when', () => {
  it('shows the session from stdin and the spend against the limits', async () => {
    await spent(5);

    const line = await statusLine(
      SESSION,
      '--daily-limit',
      '20',
      '--weekly-limit',
      '100',
    );

    expect(line).toBe(
      'Haiku 5.5 ○ 10% | $5.00/0.0M | td 25%/0.0M | wk 5%/0.0M',
    );
  });

  it('ignores a limit that is not a positive number', async () => {
    const line = await statusLine(
      SESSION,
      '--daily-limit',
      '0',
      '--weekly-limit',
      'lots',
    );

    expect(line).toContain('td -/0.0M | wk -/0.0M');
  });

  it.each([
    ['empty input', ''],
    ['input that is not JSON', 'oops'],
    ['a terminal instead of input', null],
  ])('still prints a line for %s', async (_name, input) => {
    expect(await statusLine(input)).toBe(
      'claude n/a | $0.00/0.0M | td -/0.0M | wk -/0.0M',
    );
  });

  it('says usage is not available when it cannot be stored', async () => {
    await writeFiles(home, { '.claude/projects/p/s.jsonl': '' });
    await writeFile(join(home, '.claude', 'cache'), 'a file, not a folder');

    expect(await statusLine(SESSION)).toBe('Haiku 5.5 ○ 10% | usage n/a');
  });

  it('prints a short notice instead of failing on unknown flags', async () => {
    expect(await statusLine(SESSION, '--bogus')).toBe('statusline unavailable');
  });
});
