import { useEffect, useState } from 'react';
import { fencedBlocks } from '@/shared/knowledge-blocks/fences';
import { FieldError } from './field-error';

/** Typing pause before the check, so half-written diagrams stay quiet. */
const PAUSE_MS = 400;

/** First diagram the parser rejects; the library is loaded only when there is one. */
const mermaidProblem = async (markdown: string): Promise<string | null> => {
  const diagrams = fencedBlocks(markdown, 'mermaid');
  if (diagrams.length === 0) return null;
  const { default: mermaid } = await import('mermaid');
  for (const [at, code] of diagrams.entries()) {
    try {
      await mermaid.parse(code);
    } catch (error) {
      const reason = error instanceof Error ? error.message.split('\n')[0] : '';
      return `Diagram Mermaid ${at + 1} ma błąd i będzie widoczny jako kod. ${reason}`.trim();
    }
  }
  return null;
};

/**
 * Editor warning about a broken diagram. It does not block saving: the server
 * cannot check Mermaid, so the rule would only hold here.
 */
export const MermaidWarning = ({
  id,
  source,
}: {
  id: string;
  source: string;
}) => {
  const [result, setResult] = useState<{
    source: string;
    message: string | null;
  } | null>(null);

  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      void mermaidProblem(source)
        // The library did not load: nothing is known about the diagram.
        .catch(() => null)
        .then((message) => live && setResult({ source, message }));
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [source]);

  return (
    <FieldError
      id={id}
      message={result?.source === source ? result.message : null}
    />
  );
};
