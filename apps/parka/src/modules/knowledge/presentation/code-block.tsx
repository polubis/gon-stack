import { useEffect, useState, type ReactNode } from 'react';
import {
  LanguageDescription,
  type LanguageSupport,
} from '@codemirror/language';
import { languages } from '@codemirror/language-data';
import { highlightCode, tagHighlighter, tags as t } from '@lezer/highlight';

const highlighter = tagHighlighter([
  {
    tag: [
      t.keyword,
      t.controlKeyword,
      t.operatorKeyword,
      t.definitionKeyword,
      t.moduleKeyword,
    ],
    class: 'text-syn-keyword',
  },
  { tag: [t.string, t.special(t.string), t.regexp], class: 'text-syn-string' },
  { tag: [t.number, t.bool, t.null, t.atom], class: 'text-syn-number' },
  {
    tag: [t.comment, t.lineComment, t.blockComment],
    class: 'text-syn-comment italic',
  },
  {
    tag: [t.function(t.variableName), t.function(t.propertyName)],
    class: 'text-syn-function',
  },
  {
    tag: [t.typeName, t.className, t.tagName, t.propertyName],
    class: 'text-syn-type',
  },
  { tag: [t.operator, t.attributeName], class: 'text-syn-operator' },
]);

/** Tried in order for a fence without a language; first clean parse wins. */
const GUESSES = ['Python', 'TypeScript'] as const;

type Resolved = { support: LanguageSupport; name: string; guessed: boolean };

const findByName = (name: string) =>
  LanguageDescription.matchLanguageName(languages, name, true);

const hasErrors = (support: LanguageSupport, code: string): boolean => {
  let bad = false;
  support.language.parser.parse(code).iterate({
    enter: (node) => {
      if (node.type.isError) bad = true;
      return !bad;
    },
  });
  return bad;
};

const guessName = (code: string): string | null => {
  const text = code.trim();
  if (text === '') return null;
  try {
    JSON.parse(text);
    if (/^[[{]/.test(text)) return 'JSON';
  } catch {
    // not JSON
  }
  if (/^<[a-z!][\s\S]*>$/i.test(text)) return 'HTML';
  if (/^[^{}]*\{\s*[-\w]+\s*:[^{}]*\}\s*$/.test(text)) return 'CSS';
  return null;
};

/** Language from the fence tag, else detected from the code itself. */
const resolve = async (
  code: string,
  lang: string,
): Promise<Resolved | null> => {
  const tagged = lang ? findByName(lang) : null;
  if (tagged) {
    const support = await tagged.load();
    return { support, name: tagged.name, guessed: false };
  }
  if (lang) return null;
  const named = guessName(code);
  const first = named ? findByName(named) : null;
  if (first)
    return {
      support: await first.load(),
      name: first.name,
      guessed: true,
    };
  for (const name of GUESSES) {
    const description = findByName(name);
    if (!description) continue;
    const support = await description.load();
    if (!hasErrors(support, code))
      return { support, name: description.name, guessed: true };
  }
  return null;
};

const paint = (code: string, support: LanguageSupport): ReactNode[] => {
  const out: ReactNode[] = [];
  highlightCode(
    code,
    support.language.parser.parse(code),
    highlighter,
    (text, classes) =>
      out.push(
        classes ? (
          <span key={out.length} className={classes}>
            {text}
          </span>
        ) : (
          text
        ),
      ),
    () => out.push('\n'),
  );
  return out;
};

/** Fenced code with CodeMirror syntax highlighting; language from the fence or detected. */
export const CodeBlock = ({ code, lang }: { code: string; lang: string }) => {
  const [state, setState] = useState<{
    key: string;
    resolved: Resolved | null;
  } | null>(null);
  const key = `${lang}\n${code}`;

  useEffect(() => {
    let live = true;
    resolve(code, lang)
      .then((resolved) => live && setState({ key, resolved }))
      .catch(() => live && setState({ key, resolved: null }));
    return () => {
      live = false;
    };
  }, [code, lang, key]);

  const resolved = state?.key === key ? state.resolved : null;
  return (
    <div className="flex flex-col gap-1">
      {resolved ? (
        <span
          data-e2e="knowledge:code-language"
          className="self-start text-xs font-medium text-ink-soft"
        >
          {resolved.guessed ? `${resolved.name} (wykryty)` : resolved.name}
        </span>
      ) : null}
      <pre
        tabIndex={0}
        className="overflow-x-auto overscroll-x-contain rounded-2xl bg-track p-3 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <code data-lang={resolved?.name ?? (lang || undefined)}>
          {resolved ? paint(code, resolved.support) : code}
        </code>
      </pre>
    </div>
  );
};
