import { readFileSync } from 'node:fs';
import z from 'zod';
import { describe, expect, it } from 'vitest';
import { DEMO_LESSONS } from '@/server/application/shared/knowledge-demo';
import { quizErrorMessage } from '../quiz-parse';
import { refineReelBlocks } from '../reel-refine';

const body = z.string().superRefine(refineReelBlocks);
const messages = (markdown: string): string[] =>
  body.safeParse(markdown).error?.issues.map((i) => i.message) ?? [];

const fence = (source: string, lang = 'quiz') =>
  `\`\`\`${lang}\n${source}\n\`\`\``;

const VALID =
  'type: text\nquestion: a?\nanswer: b|c\n---\ntype: single\nquestion: b?\n- [x] 1\n- [ ] 2\n---\ntype: multiple\nquestion: c?\n- [x] 1\n- [x] 2';
const BROKEN = 'type: single\nquestion: q?\n- [ ] a\n- [ ] b';

describe('quiz blocks of a reel', () => {
  it('accepts every question type', () => {
    expect(messages(`# Check\n\n${fence(VALID)}`)).toEqual([]);
  });

  it.each([
    ['type: text\nanswer: b', 'needs a `question:` line'],
    ['', 'needs a `question:` line'],
    ['question: q?\nanswer: b', 'needs `type:`'],
    ['type: essay\nquestion: q?', 'needs `type:`'],
    ['type: text\nquestion: q?', 'needs an `answer:` line'],
    ['type: text\nquestion: q?\nanswer: |', 'needs an `answer:` line'],
    ['type: single\nquestion: q?\n- [x] a', 'at least two options'],
    ['type: multiple\nquestion: q?', 'at least two options'],
    [BROKEN, 'needs a correct option'],
    [
      'type: multiple\nquestion: q?\n- [ ] a\n- [ ] b',
      'needs a correct option',
    ],
    ['type: single\nquestion: q?\n- [x] a\n- [x] b', 'exactly one `[x]`'],
  ])('refuses a broken question and says why (%#)', (source, reason) => {
    const [message] = messages(fence(source));

    expect(message).toContain('Quiz block 1: question 1 ');
    expect(message).toContain(reason);
  });

  it('numbers the block among quizzes and the question inside it', () => {
    const markdown = [
      fence('const a = 1;', 'js'),
      fence(VALID),
      `~~~Quiz\n${VALID}\n---\n~~~`,
    ].join('\n\n');

    expect(quizErrorMessage(markdown)).toContain(
      'Quiz block 2: question 4 needs a `question:` line.',
    );
  });

  it('reads Windows line endings and an unclosed fence like the reader does', () => {
    expect(messages(fence(VALID).replace(/\n/g, '\r\n'))).toEqual([]);
    expect(messages(`\`\`\`quiz\n${BROKEN}`)).toHaveLength(1);
  });

  it.each([
    `\`\`\`\`markdown\n${fence(BROKEN)}\n\`\`\`\``,
    `~~~text\n${fence(BROKEN)}\n~~~`,
  ])('ignores a quiz quoted inside another fence (%#)', (markdown) => {
    expect(messages(markdown)).toEqual([]);
  });

  it('reports a broken quiz and a broken exam together', () => {
    const found = messages(`${fence(BROKEN)}\n${fence(VALID, 'exam')}`);

    expect(found).toEqual([
      expect.stringContaining('Quiz block 1'),
      expect.stringContaining('Exam block 1'),
    ]);
  });
});

describe('shipped content', () => {
  it('keeps every demo course reel valid', () => {
    const reels = DEMO_LESSONS.flatMap((lesson) => lesson.reels);

    expect(reels.flatMap(messages)).toEqual([]);
  });

  it('keeps the authoring guide examples valid', () => {
    const guide = readFileSync(
      'src/server/mcp/course-authoring-guide.md',
      'utf8',
    );

    expect(guide).toContain('```quiz');
    expect(messages(guide)).toEqual([]);
  });
});
