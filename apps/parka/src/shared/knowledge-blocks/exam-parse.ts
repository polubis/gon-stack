import type z from 'zod';
import { parseQuizLines, type QuizItem } from './quiz-parse';

export const EXAM_LIMITS = {
  attempts: { min: 1, max: 10 },
  /** Whole exam, in minutes. */
  duration: { min: 1, max: 240 },
  /** One question, in seconds. */
  questionTime: { min: 5, max: 600 },
} as const;

export type ExamConfig = {
  attempts: number;
  /** Minutes for the whole exam. */
  durationMin: number;
  /** Seconds for one question. */
  questionSec: number;
};

export type ExamErrorCode =
  | 'attempts-missing'
  | 'attempts-invalid'
  | 'duration-missing'
  | 'duration-invalid'
  | 'question-time-missing'
  | 'question-time-invalid'
  | 'questions-invalid';

export type ExamParse =
  | { ok: true; config: ExamConfig; items: QuizItem[] }
  | { ok: false; code: ExamErrorCode; message: string };

type Header = {
  key: 'attempts' | 'duration' | 'questionTime';
  name: string;
  line: RegExp;
  hint: string;
};

const HEADERS: readonly Header[] = [
  {
    key: 'attempts',
    name: 'attempts',
    line: /^\s*attempts\s*:\s*(.*)$/i,
    hint: `a whole number from ${EXAM_LIMITS.attempts.min} to ${EXAM_LIMITS.attempts.max}`,
  },
  {
    key: 'duration',
    name: 'duration',
    line: /^\s*duration\s*:\s*(.*)$/i,
    hint: `minutes for the whole exam, a whole number from ${EXAM_LIMITS.duration.min} to ${EXAM_LIMITS.duration.max}`,
  },
  {
    key: 'questionTime',
    name: 'question-time',
    line: /^\s*question-time\s*:\s*(.*)$/i,
    hint: `seconds for one question, a whole number from ${EXAM_LIMITS.questionTime.min} to ${EXAM_LIMITS.questionTime.max}`,
  },
];

const CODE: Record<Header['key'], [ExamErrorCode, ExamErrorCode]> = {
  attempts: ['attempts-missing', 'attempts-invalid'],
  duration: ['duration-missing', 'duration-invalid'],
  questionTime: ['question-time-missing', 'question-time-invalid'],
};

const whole = (raw: string, min: number, max: number): number | null =>
  /^\d{1,4}$/.test(raw.trim()) && Number(raw) >= min && Number(raw) <= max
    ? Number(raw)
    : null;

const RANGE: Record<Header['key'], { min: number; max: number }> = {
  attempts: EXAM_LIMITS.attempts,
  duration: EXAM_LIMITS.duration,
  questionTime: EXAM_LIMITS.questionTime,
};

/**
 * Exam source = a quiz (same items, same `---` separators) plus three
 * REQUIRED header lines before the first question: `attempts:`, `duration:`
 * (minutes) and `question-time:` (seconds). A missing or out of range value
 * gives a readable error instead of an exam.
 */
export const parseExam = (source: string): ExamParse => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const found: Partial<Record<Header['key'], string>> = {};
  const rest: string[] = [];
  let seenItem = false;
  for (const line of lines) {
    if (/^\s*-{3,}\s*$/.test(line) || /^\s*(type|question)\s*:/i.test(line))
      seenItem = true;
    const header = seenItem
      ? undefined
      : HEADERS.find((h) => h.line.test(line));
    if (header) found[header.key] = header.line.exec(line)![1]!;
    else rest.push(line);
  }

  const values: Partial<Record<Header['key'], number>> = {};
  for (const header of HEADERS) {
    const raw = found[header.key];
    const [missing, invalid] = CODE[header.key];
    if (raw === undefined)
      return {
        ok: false,
        code: missing,
        message: `Exam block needs \`${header.name}:\` (${header.hint}).`,
      };
    const range = RANGE[header.key];
    const value = whole(raw, range.min, range.max);
    if (value === null)
      return {
        ok: false,
        code: invalid,
        message: `Exam \`${header.name}: ${raw.trim()}\` is not valid, use ${header.hint}.`,
      };
    values[header.key] = value;
  }

  if (values.questionTime! > values.duration! * 60)
    return {
      ok: false,
      code: 'question-time-invalid',
      message: `Exam \`question-time: ${values.questionTime}\` is longer than the whole exam (\`duration: ${values.duration}\` minutes), use a shorter time per question.`,
    };
  const items = parseQuizLines(withoutLeadingRule(rest));
  if (!items || items.length === 0)
    return {
      ok: false,
      code: 'questions-invalid',
      message:
        'Exam block needs at least one valid question, written like a quiz (`type:`, `question:`, answers).',
    };
  return {
    ok: true,
    config: {
      attempts: values.attempts!,
      durationMin: values.duration!,
      questionSec: values.questionTime!,
    },
    items,
  };
};

/** Header lines may be followed by a `---` before the first question. */
const withoutLeadingRule = (lines: string[]): string[] => {
  const first = lines.findIndex((l) => l.trim() !== '');
  return first !== -1 && /^\s*-{3,}\s*$/.test(lines[first]!)
    ? lines.slice(first + 1)
    : lines.slice(Math.max(first, 0));
};

const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/;

/**
 * Every `exam` fenced block of a Markdown body that is not a valid exam, with
 * its position among the exam blocks. Empty when the body is fine.
 */
export const examErrors = (
  markdown: string,
): { index: number; code: ExamErrorCode; message: string }[] => {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const errors: { index: number; code: ExamErrorCode; message: string }[] = [];
  let index = 0;
  for (let i = 0; i < lines.length; i++) {
    const open = FENCE_OPEN.exec(lines[i]!);
    if (!open) continue;
    const isExam = open[2]!.toLowerCase() === 'exam';
    const marker = open[1]!;
    const close = new RegExp(`^\\s*\\${marker[0]}{${marker.length},}\\s*$`);
    const block: string[] = [];
    i++;
    while (i < lines.length && !close.test(lines[i]!)) block.push(lines[i++]!);
    if (!isExam) continue;
    const parsed = parseExam(block.join('\n'));
    if (!parsed.ok)
      errors.push({ index, code: parsed.code, message: parsed.message });
    index++;
  }
  return errors;
};

/** One message for an API or MCP caller, or `null` when all exams are valid. */
export const examErrorMessage = (markdown: string): string | null => {
  const [first] = examErrors(markdown);
  return first ? `Exam block ${first.index + 1}: ${first.message}` : null;
};

/** `superRefine` callback for a reel body: every `exam` block must be a valid exam. */
export const refineExamBlocks = (value: string, ctx: z.RefinementCtx): void => {
  const message = examErrorMessage(value);
  if (message) ctx.addIssue({ code: 'custom', message });
};
