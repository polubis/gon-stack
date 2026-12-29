import { fencedBlocks } from './fences';

type Option = { text: string; correct: boolean };

export type QuizItem =
  | { type: 'text'; question: string; answers: string[] }
  | { type: 'single' | 'multiple'; question: string; options: Option[] };

export type QuizErrorCode =
  | 'question-missing'
  | 'type-invalid'
  | 'answer-missing'
  | 'options-too-few'
  | 'correct-missing'
  | 'correct-multiple';

const QUIZ_ERROR: Record<QuizErrorCode, string> = {
  'question-missing': 'needs a `question:` line.',
  'type-invalid': 'needs `type:` set to `text`, `single` or `multiple`.',
  'answer-missing': 'of type `text` needs an `answer:` line.',
  'options-too-few':
    'needs at least two options, written `- [x] right` or `- [ ] wrong`.',
  'correct-missing': 'needs a correct option marked `[x]`.',
  'correct-multiple':
    'of type `single` allows exactly one `[x]`, use `type: multiple` for more.',
};

const OPTION = /^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/;
const FIELD = /^\s*(type|question|answer)\s*:\s*(.*)$/i;

export const normalizeAnswer = (value: string): string =>
  value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const parseItem = (lines: string[]): QuizItem | QuizErrorCode => {
  let type = '';
  let question = '';
  let answer = '';
  const options: Option[] = [];
  for (const line of lines) {
    const option = OPTION.exec(line);
    if (option) {
      options.push({
        text: option[2]!.trim(),
        correct: option[1]!.toLowerCase() === 'x',
      });
      continue;
    }
    const field = FIELD.exec(line);
    if (!field) continue;
    const value = field[2]!.trim();
    const name = field[1]!.toLowerCase();
    if (name === 'type') type = value.toLowerCase();
    else if (name === 'question') question = value;
    else answer = value;
  }
  if (!question) return 'question-missing';
  if (type === 'text') {
    const answers = answer
      .split('|')
      .map(normalizeAnswer)
      .filter((a) => a !== '');
    return answers.length > 0 ? { type, question, answers } : 'answer-missing';
  }
  if (type !== 'single' && type !== 'multiple') return 'type-invalid';
  const correct = options.filter((o) => o.correct).length;
  if (options.length < 2) return 'options-too-few';
  if (correct === 0) return 'correct-missing';
  if (type === 'single' && correct !== 1) return 'correct-multiple';
  return { type, question, options };
};

/** Items of a block, one per part between `---` lines, valid or not. */
const readItems = (lines: string[]): (QuizItem | QuizErrorCode)[] => {
  const parts: string[][] = [[]];
  for (const line of lines) {
    if (/^\s*-{3,}\s*$/.test(line)) parts.push([]);
    else parts.at(-1)!.push(line);
  }
  return parts.map(parseItem);
};

/** Splits a block into items by `---` lines; `null` when any item is invalid. */
export const parseQuizLines = (lines: string[]): QuizItem[] | null => {
  const items = readItems(lines);
  return items.every((item) => typeof item !== 'string') ? items : null;
};

/**
 * Quiz source: items separated by a `---` line. Each item has `type:`
 * (`text` | `single` | `multiple`) and `question:`. `text` adds `answer:`
 * (alternatives split by `|`), the others list `- [x] ok` / `- [ ] no`.
 * Returns `null` when any item is invalid.
 */
export const parseQuiz = (source: string): QuizItem[] | null =>
  parseQuizLines(source.replace(/\r\n?/g, '\n').split('\n'));

export type QuizError = {
  /** Position among the quiz blocks of the text. */
  index: number;
  /** Position of the first broken question inside the block. */
  question: number;
  code: QuizErrorCode;
};

/** Every `quiz` fenced block of a Markdown body that readers would see as raw code. */
export const quizErrors = (markdown: string): QuizError[] =>
  fencedBlocks(markdown, 'quiz').flatMap((source, index) => {
    const items = readItems(source.split('\n'));
    const question = items.findIndex((item) => typeof item === 'string');
    const code = items[question];
    return typeof code === 'string' ? [{ index, question, code }] : [];
  });

/** One message for an API or MCP caller, or `null` when all quizzes are valid. */
export const quizErrorMessage = (markdown: string): string | null => {
  const [first] = quizErrors(markdown);
  return first
    ? `Quiz block ${first.index + 1}: question ${first.question + 1} ${QUIZ_ERROR[first.code]}`
    : null;
};
