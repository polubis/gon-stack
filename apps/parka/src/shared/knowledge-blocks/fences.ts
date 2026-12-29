const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/;
const PART_SPLIT = /^\s*-{3,}\s*$/m;

/** Markdown the reader renders from inside a block: slides and stage bodies. */
const nested = (lang: string, source: string): string[] => {
  if (lang !== 'slideshow' && lang !== 'timeline') return [];
  const parts = source.split(PART_SPLIT).filter((part) => part.trim() !== '');
  // The first line of a timeline stage is its title, not Markdown.
  return lang === 'slideshow'
    ? parts
    : parts.map((part) => part.trim().split('\n').slice(1).join('\n'));
};

/**
 * Source of every fenced block of the given language that readers would render,
 * in order. A fence inside a code block is plain text, so it is not returned;
 * one inside a slideshow or timeline is.
 */
export const fencedBlocks = (markdown: string, lang: string): string[] => {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const open = FENCE_OPEN.exec(lines[i]!);
    if (!open) continue;
    const marker = open[1]!;
    const close = new RegExp(`^\\s*\\${marker[0]}{${marker.length},}\\s*$`);
    const block: string[] = [];
    i++;
    while (i < lines.length && !close.test(lines[i]!)) block.push(lines[i++]!);
    const found = open[2]!.toLowerCase();
    const source = block.join('\n');
    if (found === lang) blocks.push(source);
    else
      for (const part of nested(found, source))
        blocks.push(...fencedBlocks(part, lang));
  }
  return blocks;
};
