import type { ReactNode } from 'react';
import { CodeBlock } from './code-block';
import { MermaidBlock } from './mermaid-block';
import { parseQuiz } from '@/shared/knowledge-blocks/quiz-parse';
import type { ExamHost } from '../integration/exams';
import { Exam } from './exam';
import { Quiz } from './quiz';
import { Slideshow } from './slideshow';
import { Timeline } from './timeline';

type Block =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'code'; text: string; lang: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'rule' }
  | { type: 'paragraph'; text: string };

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const FENCE = /^(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const safeHref = (raw: string): string | undefined => {
  try {
    const url = new URL(raw);
    return SAFE_PROTOCOLS.has(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
};

const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

const startsBlock = (line: string, next: string | undefined): boolean =>
  FENCE.test(line) ||
  HEADING.test(line) ||
  line.startsWith('>') ||
  BULLET.test(line) ||
  NUMBERED.test(line) ||
  /^\s*([-*_])(\s*\1){2,}\s*$/.test(line) ||
  (line.includes('|') && next !== undefined && TABLE_RULE.test(next));

const parse = (source: string): Block[] => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === '') {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const code: string[] = [];
      const marker = fence[1]!;
      const close = new RegExp(`^\\${marker[0]}{${marker.length},}\\s*$`);
      i++;
      while (i < lines.length && !close.test(lines[i]!)) code.push(lines[i++]!);
      i++;
      blocks.push({
        type: 'code',
        text: code.join('\n'),
        lang: fence[2]!.toLowerCase(),
      });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({
        type: 'heading',
        level: Math.min(heading[1]!.length, 3) as 1 | 2 | 3,
        text: heading[2]!.replace(/\s+#+\s*$/, ''),
      });
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('>'))
        quote.push(lines[i++]!.replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', text: quote.join('\n') });
      continue;
    }
    const list = BULLET.test(line)
      ? BULLET
      : NUMBERED.test(line)
        ? NUMBERED
        : null;
    if (list) {
      const items: string[] = [];
      while (i < lines.length && list.test(lines[i]!))
        items.push(list.exec(lines[i++]!)![1]!);
      blocks.push({ type: 'list', ordered: list === NUMBERED, items });
      continue;
    }
    if (line.includes('|') && lines[i + 1] && TABLE_RULE.test(lines[i + 1]!)) {
      const head = cells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i]!.includes('|'))
        rows.push(cells(lines[i++]!));
      blocks.push({ type: 'table', head, rows });
      continue;
    }
    const text: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      (text.length === 0 || !startsBlock(lines[i]!, lines[i + 1]))
    )
      text.push(lines[i++]!);
    blocks.push({ type: 'paragraph', text: text.join('\n') });
  }
  return blocks;
};

// `_` and `__` follow CommonMark: no emphasis inside a word (`max_output_tokens`).
const WORD = String.raw`[\p{L}\p{M}\p{N}_]`;
// Emphasis body; code spans and link addresses are skipped whole, so an
// underscore inside them never closes it. The alternatives never overlap, so a
// failed match cannot backtrack exponentially.
const CODE_SPAN = '`[^`]*`';
const LONE_TICK = '`(?![^`]*`)';
const LINK_TAIL = String.raw`\]\([^)\s]+\)`;
const BODY = `((?:${CODE_SPAN}|${LONE_TICK}|${LINK_TAIL}|(?!${LINK_TAIL})[^\`])+?)`;

const INLINE = new RegExp(
  [
    /`([^`]+)`/.source,
    /\*\*([^*]+)\*\*/.source,
    String.raw`(?<!${WORD})__(?!_*(?:\s|$))${BODY}(?<!\s_*)__(?!${WORD})`,
    /\*([^*\s][^*]*)\*/.source,
    String.raw`(?<!${WORD})_(?![\s_])${BODY}(?<!\s_*)_(?!${WORD})`,
    /\[([^\]]+)\]\(([^)\s]+)\)/.source,
  ].join('|'),
  'gu',
);

const inline = (text: string, key = ''): ReactNode[] => {
  const out: ReactNode[] = [];
  let end = 0;
  let n = 0;
  // Matched against the whole text, so lookbehinds see what precedes a marker.
  for (const m of text.matchAll(INLINE)) {
    if (m.index > end) out.push(text.slice(end, m.index));
    end = m.index + m[0].length;
    const k = `${key}${n++}`;
    if (m[1] !== undefined)
      out.push(
        <code
          key={k}
          className="rounded-md bg-track px-1.5 py-0.5 font-mono text-[0.9em]"
        >
          {m[1]}
        </code>,
      );
    else if (m[2] !== undefined || m[3] !== undefined)
      out.push(
        <strong key={k} className="font-semibold">
          {inline(m[2] ?? m[3]!, k)}
        </strong>,
      );
    else if (m[4] !== undefined || m[5] !== undefined)
      out.push(<em key={k}>{inline(m[4] ?? m[5]!, k)}</em>);
    else if (safeHref(m[7]!) !== undefined)
      out.push(
        <a
          key={k}
          href={safeHref(m[7]!)}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-brand underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {inline(m[6]!, k)}
        </a>,
      );
    else out.push(m[6]);
  }
  if (end < text.length) out.push(text.slice(end));
  return out;
};

const HEADING_CLASS = {
  1: 'text-2xl font-bold',
  2: 'text-xl font-semibold',
  3: 'text-lg font-semibold',
} as const;

const lineBreaks = (text: string, key: string): ReactNode[] =>
  text
    .split('\n')
    .flatMap((line, at) => [
      ...(at > 0 ? [<br key={`${key}br${at}`} />] : []),
      ...inline(line, `${key}l${at}`),
    ]);

const render = (
  block: Block,
  key: number,
  exam: { host?: ExamHost; index: number },
): ReactNode => {
  switch (block.type) {
    case 'heading': {
      const Tag = `h${block.level + 1}` as 'h2' | 'h3' | 'h4';
      return (
        <Tag key={key} className={HEADING_CLASS[block.level]}>
          {inline(block.text)}
        </Tag>
      );
    }
    case 'code': {
      if (block.lang === 'slideshow')
        return <Slideshow key={key} source={block.text} />;
      if (block.lang === 'timeline')
        return <Timeline key={key} source={block.text} />;
      if (block.lang === 'exam')
        return (
          <Exam
            key={key}
            source={block.text}
            index={exam.index}
            host={exam.host}
          />
        );
      const quiz = block.lang === 'quiz' ? parseQuiz(block.text) : null;
      if (quiz) return <Quiz key={key} items={quiz} />;
      if (block.lang === 'mermaid')
        return <MermaidBlock key={key} code={block.text} />;
      return <CodeBlock key={key} code={block.text} lang={block.lang} />;
    }
    case 'quote':
      return (
        <blockquote
          key={key}
          className="border-l-4 border-brand pl-3 text-ink-soft"
        >
          {lineBreaks(block.text, `q${key}`)}
        </blockquote>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag
          key={key}
          className={`flex flex-col gap-1 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
        >
          {block.items.map((item, at) => (
            <li key={at}>{inline(item, `i${key}-${at}`)}</li>
          ))}
        </Tag>
      );
    }
    case 'table':
      return (
        <div key={key} className="overflow-x-auto overscroll-x-contain">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                {block.head.map((cell, at) => (
                  <th
                    key={at}
                    scope="col"
                    className="border-b border-line-strong px-2 py-1 font-semibold"
                  >
                    {inline(cell, `h${key}-${at}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, at) => (
                    <td key={at} className="border-b border-line px-2 py-1">
                      {inline(cell, `c${key}-${r}-${at}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'rule':
      return <hr key={key} className="border-line" />;
    case 'paragraph':
      return <p key={key}>{lineBreaks(block.text, `p${key}`)}</p>;
  }
};

/**
 * Safe Markdown: parsed into React elements, never HTML. Raw tags show as
 * text, only `http(s)` and `mailto` links are kept (opened with `noopener`).
 * Supports headings, lists, bold/italic, inline code, fenced code,
 * blockquotes, tables, rules and links. Fences tagged `slideshow` and
 * `timeline` render as a slide carousel and a staged timeline; `exam` is a
 * quiz with attempts and time limits, saved through `exam`.
 */
export const Markdown = ({
  source,
  exam,
}: {
  source: string;
  /** Where the reel lives, so an `exam` block can save its results; none = preview. */
  exam?: ExamHost;
}) => {
  const blocks = parse(source);
  const exams = blocks.filter(
    (block) => block.type === 'code' && block.lang === 'exam',
  );
  return (
    <div className="flex flex-col gap-3 break-words text-base leading-relaxed text-ink">
      {blocks.map((block, key) =>
        render(block, key, {
          host: exam,
          index: Math.max(exams.indexOf(block), 0),
        }),
      )}
    </div>
  );
};
