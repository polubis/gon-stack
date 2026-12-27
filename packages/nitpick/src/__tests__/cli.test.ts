import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureOutput, project } from './support.js';

const { errors } = captureOutput();

const { argv } = process;
afterEach(() => {
  process.argv = argv;
});

/** Imports the bin as a shell would start it and gives its exit code. */
const nitpick = async (cwd: string, ...args: string[]) => {
  vi.resetModules();
  process.argv = ['node', 'nitpick', ...args];
  vi.spyOn(process, 'cwd').mockReturnValue(cwd);
  const exit = vi
    .spyOn(process, 'exit')
    .mockImplementation(() => undefined as never);
  await import('../cli.js');
  return exit.mock.lastCall?.[0];
};

describe('Nitpick command works when', () => {
  it('syncs the project it is started in, then the check passes', async () => {
    const root = await project(
      `export default { rules: { g: { r: { doc: 'do r' } } } };`,
    );

    expect(await nitpick(root, '--sync')).toBe(0);
    expect(await readFile(join(root, '.ai', 'rules', 'g.md'), 'utf8')).toBe(
      '## G\n\n1. do r\n',
    );
    expect(await nitpick(root, '--check')).toBe(0);
  });

  it('exits with the code of the failure', async () => {
    const root = await project(`export default { rules: {} };`);

    expect(await nitpick(root, '--check')).toBe(1);
    expect(await nitpick(root, '--bogus')).toBe(2);
    expect(errors.join('\n')).toContain('Usage: nitpick');
  });
});
