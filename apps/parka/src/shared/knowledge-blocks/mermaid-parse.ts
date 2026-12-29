import { fencedBlocks } from './fences';

export type MermaidError = {
  /** Position among the Mermaid blocks of the text. */
  index: number;
  reason: string;
};

const MAX_REASON = 300;

const reasonOf = (error: unknown): string => {
  // The first line says what and where; a code frame follows it.
  const message = error instanceof Error ? error.message : String(error);
  return message.split('\n', 1)[0]!.slice(0, MAX_REASON);
};

/**
 * First `mermaid` fenced block of a Markdown body that readers would see as raw
 * code. Checks syntax only. The parsers load on the first diagram.
 */
export const mermaidError = async (
  markdown: string,
): Promise<MermaidError | null> => {
  const diagrams = fencedBlocks(markdown, 'mermaid');
  if (diagrams.length === 0) return null;
  const { parseDiagram } = await import('./mermaid-engine');
  for (const [index, code] of diagrams.entries()) {
    try {
      await parseDiagram(code);
    } catch (error) {
      return { index, reason: reasonOf(error) };
    }
  }
  return null;
};

/** One message for an API or MCP caller, or `null` when all diagrams parse. */
export const mermaidErrorMessage = async (
  markdown: string,
): Promise<string | null> => {
  const found = await mermaidError(markdown);
  return found ? `Mermaid block ${found.index + 1}: ${found.reason}` : null;
};
