type Option = { text: string; correct: boolean };

export type QuizItem =
  | { type: 'text'; question: string; answers: string[] }
  | { type: 'single' | 'multiple'; question: string; options: Option[] };

const OPTION = /^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/;
const FIELD = /^\s*(type|question|answer)\s*:\s*(.*)$/i;

export const normalizeAnswer = (value: string): string =>
  value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

const parseItem = (lines: string[]): QuizItem | null => {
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
  if (!question) return null;
  if (type === 'text') {
    const answers = answer
      .split('|')
      .map(normalizeAnswer)
      .filter((a) => a !== '');
    return answers.length > 0 ? { type, question, answers } : null;
  }
  if (type !== 'single' && type !== 'multiple') return null;
  const correct = options.filter((o) => o.correct).length;
  if (options.length < 2 || correct === 0) return null;
  if (type === 'single' && correct !== 1) return null;
  return { type, question, options };
};

/** Splits a block into items by `---` lines; `null` when any item is invalid. */
export const parseQuizLines = (lines: string[]): QuizItem[] | null => {
  const items: QuizItem[] = [];
  let current: string[] = [];
  const flush = (): boolean => {
    const item = parseItem(current);
    current = [];
    if (!item) return false;
    items.push(item);
    return true;
  };
  for (const line of lines) {
    if (/^\s*-{3,}\s*$/.test(line)) {
      if (!flush()) return null;
    } else current.push(line);
  }
  return flush() ? items : null;
};

/**
 * Quiz source: items separated by a `---` line. Each item has `type:`
 * (`text` | `single` | `multiple`) and `question:`. `text` adds `answer:`
 * (alternatives split by `|`), the others list `- [x] ok` / `- [ ] no`.
 * Returns `null` when any item is invalid.
 */
export const parseQuiz = (source: string): QuizItem[] | null =>
  parseQuizLines(source.replace(/\r\n?/g, '\n').split('\n'));
