import { useEffect, useRef, useState } from 'react';
import { fencedBlocks } from '@/shared/knowledge-blocks/fences';
import { mermaidError } from '@/shared/knowledge-blocks/mermaid-parse';

const problemOf = async (source: string): Promise<string | null> => {
  const found = await mermaidError(source);
  return found
    ? `Diagram Mermaid ${found.index + 1} ma błąd: ${found.reason}`
    : null;
};

/**
 * Broken diagrams of Markdown texts, checked like the server does. The returned
 * lookup gives the message to show, `null` for a fine text and `undefined`
 * while the check runs.
 */
export const useDiagramProblems = (sources: string[]) => {
  const [found, setFound] = useState<ReadonlyMap<string, string | null>>(
    new Map(),
  );
  const started = useRef(new Set<string>());
  const hasDiagram = (source: string) =>
    fencedBlocks(source, 'mermaid').length > 0;

  useEffect(() => {
    for (const source of sources) {
      if (started.current.has(source) || !hasDiagram(source)) continue;
      started.current.add(source);
      void problemOf(source)
        // The parsers did not load: the server still checks on save.
        .catch(() => null)
        .then((problem) =>
          setFound((all) => new Map(all).set(source, problem)),
        );
    }
  });

  return (source: string): string | null | undefined =>
    hasDiagram(source) ? found.get(source) : null;
};
