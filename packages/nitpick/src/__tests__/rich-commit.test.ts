import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  richCommit,
  richCommitTemplateReference,
} from '../rules/rich-commit.js';
import { reportsOf } from './support.js';

const commitProblems = (message: string) =>
  reportsOf(richCommit, { messages: [message] });

const valid = `fix(repo): prevent racing of requests

- Introduce a request id
  - Nested list
- Other points`;

describe('Rule override works when', () => {
  it('a spread copy replaces the check', async () => {
    const custom = { ...richCommit, run: () => {}, fix: 'x' };

    expect(await reportsOf(custom, { messages: ['oops'] })).toEqual([]);
  });
});

describe('Commit footers and trailers work when', () => {
  it('a commit with a nested change list is accepted', async () => {
    expect(await commitProblems(valid)).toEqual([]);
  });

  it('a breaking change marker is accepted', async () => {
    expect(
      await commitProblems(valid.replace('fix(repo):', 'fix(repo)!:')),
    ).toEqual([]);
  });

  it.each([
    'Refs: #123',
    'Reviewed-by: Z',
    'Co-authored-by: A <a@b.c>',
    'Generated with Claude Code',
    '- Co-Authored-By: A',
    '- Fixes #1',
    '🤖 note',
  ])('rejects footer %s', async (footer) => {
    expect(await commitProblems(`${valid}\n${footer}`)).toEqual([
      `Footer, trailer, reference or credit not allowed, found "${footer}"`,
    ]);
  });

  describe('Claude session trailer', () => {
    const trailer = 'Claude-Session: https://claude.ai/code/session_01AbC-x_9';

    it('accepts it after a blank line', async () => {
      expect(await commitProblems(`${valid}\n\n${trailer}\n`)).toEqual([]);
    });

    it('accepts it without a blank line', async () => {
      expect(await commitProblems(`${valid}\n${trailer}`)).toEqual([]);
    });

    it.each([
      'Claude-Session: https://example.com/session_1',
      'Claude-Session: https://claude.ai/code/session_',
      'Claude-Session: https://claude.ai/code/session_1 extra',
      'Claude-Session: https://claude.ai/code/other_1',
      'Session: https://claude.ai/code/session_1',
    ])('rejects lookalike %s', async (line) => {
      expect(await commitProblems(`${valid}\n\n${line}`)).not.toEqual([]);
    });

    it('rejects it followed by another trailer', async () => {
      expect(
        await commitProblems(`${valid}\n\n${trailer}\nCo-authored-by: A`),
      ).not.toEqual([]);
    });

    it('rejects Co-authored-by before it', async () => {
      expect(
        await commitProblems(`${valid}\n\nCo-authored-by: A\n${trailer}`),
      ).not.toEqual([]);
    });

    it('rejects it in the middle of the list', async () => {
      expect(
        await commitProblems(
          `${valid.replace('- Other', `${trailer}\n- Other`)}`,
        ),
      ).not.toEqual([]);
    });

    it('rejects a blank line inside the list before it', async () => {
      expect(
        await commitProblems(
          `${valid.replace('\n- Other', '\n\n- Other')}\n\n${trailer}`,
        ),
      ).toEqual(['Blank line not allowed inside the change list']);
    });

    it('rejects it as the only body', async () => {
      expect(await commitProblems(`fix(repo): title\n\n${trailer}`)).toEqual([
        'Body with a "- " change list is required',
      ]);
    });
  });
});

describe('Rule guidance works when', () => {
  it('the instruction file leads to the commit template', async () => {
    const { doc } = richCommit;
    if (typeof doc !== 'object') throw new Error('expected file');
    expect(await readFile(doc.file, 'utf8')).toContain(
      '{{ref:rich-commit-template}}',
    );
    expect(await readFile(richCommitTemplateReference, 'utf8')).toContain(
      'fix(repo)!: prevent racing of requests',
    );
  });
});
