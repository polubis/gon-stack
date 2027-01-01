import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  run,
  captureOutput,
  project as makeProject,
  writeFiles,
} from './support.js';

const SKILL = '---\nname: s\ndescription: d\n---\n\nbody\n';

const project = (output = '') =>
  makeProject(
    `export default {
  ${output}
  agents: { a: { doc: 'agent' } },
  skills: { s: { source: './skills/s' } },
  refs: { r: './r.md' },
  rules: { g: { x: { doc: 'do x' } } },
};`,
    { '.nitpick/r.md': 'ref', '.nitpick/skills/s/SKILL.md': SKILL },
  );

const put = (root: string, name: string) => writeFiles(root, { [name]: 'x' });

const has = (root: string, name: string) => existsSync(join(root, name));

const { errors } = captureOutput();

describe('Stale generated files work when', () => {
  it('sync removes stale rule, agent, reference and skill files', async () => {
    const root = await project();
    await run(['--sync'], root);
    const stale = [
      '.ai/rules/old.md',
      '.ai/agents/old.md',
      '.ai/references/old.md',
      '.ai/skills/s/old.md',
    ];
    for (const name of stale) await put(root, name);

    expect(await run(['--sync'], root)).toBe(0);

    for (const name of stale) expect(has(root, name)).toBe(false);
    expect(has(root, '.ai/skills/s/SKILL.md')).toBe(true);
    expect(await run(['--check'], root)).toBe(0);
  });

  it('check reports each stale file', async () => {
    const root = await project();
    await run(['--sync'], root);
    await put(root, '.ai/rules/old.md');
    await put(root, '.ai/skills/gone/SKILL.md');

    expect(await run(['--check'], root)).toBe(1);

    expect(errors).toEqual([
      expect.stringMatching(/rules.old\.md is stale, run pnpm nitpick:sync$/),
      expect.stringMatching(
        /skills.gone.SKILL\.md is stale, run pnpm nitpick:sync$/,
      ),
    ]);
  });

  it('pre-commit fails on outdated or stale docs and passes synced ones', async () => {
    const root = await project();
    await run(['--sync'], root);
    expect(await run(['--pre-commit'], root)).toBe(0);

    await writeFiles(root, {
      '.nitpick/skills/s/SKILL.md': `${SKILL}edited\n`,
      '.ai/agents/old.md': 'x',
    });

    expect(await run(['--pre-commit'], root)).toBe(1);
    expect(errors).toEqual([
      expect.stringMatching(
        /s.SKILL\.md is out of date, run pnpm nitpick:sync$/,
      ),
      expect.stringMatching(/old\.md is stale, run pnpm nitpick:sync$/),
    ]);
  });

  it('sync removes the directory of a deleted skill', async () => {
    const root = await project();
    await run(['--sync'], root);
    await put(root, '.ai/skills/gone/references/deep/a.md');

    await run(['--sync'], root);

    expect(has(root, '.ai/skills/gone')).toBe(false);
    expect(has(root, '.ai/skills/s')).toBe(true);
  });

  it('sync leaves unrelated files in the output dir alone', async () => {
    const root = await project();
    await put(root, '.ai/keep.txt');
    await put(root, '.ai/other/keep.txt');
    await put(root, '.ai/settings.local.json');

    await run(['--sync'], root);

    expect(has(root, '.ai/keep.txt')).toBe(true);
    expect(has(root, '.ai/other/keep.txt')).toBe(true);
    expect(has(root, '.ai/settings.local.json')).toBe(true);
    expect(await run(['--check'], root)).toBe(0);
  });

  it('sync removes what was generated for units gone from the config', async () => {
    const root = await makeProject('export default { rules: {} };', {
      '.ai/agents/a.md': 'agent',
      '.ai/references/r.md': 'ref',
      '.ai/rules/g.md': 'rules',
      '.ai/skills/s/SKILL.md': SKILL,
    });

    expect(await run(['--sync'], root)).toBe(0);

    for (const name of [
      'agents',
      'commands',
      'references',
      'rules',
      'skills',
    ]) {
      expect(has(root, `.ai/${name}`)).toBe(false);
    }
  });

  it('sync works when managed dirs are missing', async () => {
    const root = await makeProject('export default { rules: {} };');

    expect(await run(['--sync'], root)).toBe(0);
    expect(await run(['--check'], root)).toBe(0);
  });

  it('sync never prunes when the output path is the project root', async () => {
    const root = await project("output: [{ path: '.', root: 'AGENTS.md' }],");
    await put(root, 'rules/mine.md');

    await run(['--sync'], root);

    expect(has(root, 'rules/mine.md')).toBe(true);
    expect(await run(['--check'], root)).toBe(0);
  });

  it('sync never prunes when the output path is outside the project', async () => {
    const outside = `nitpick-outside-${Date.now()}`;
    const root = await project(
      `output: [{ path: '../${outside}', root: 'AGENTS.md' }],`,
    );
    const target = join(root, '..', outside);
    await put(target, 'rules/mine.md');

    await run(['--sync'], root);

    expect(has(target, 'rules/mine.md')).toBe(true);
    await rm(target, { recursive: true });
  });
});
