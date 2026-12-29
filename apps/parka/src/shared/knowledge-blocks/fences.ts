const FENCE_OPEN = /^\s*(`{3,}|~{3,})\s*([\w+-]*)[^`]*$/;

/**
 * Source of every top-level fenced block of the given language. A fence nested
 * inside another one is plain text of the outer block, so it is not returned.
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
    if (open[2]!.toLowerCase() === lang) blocks.push(block.join('\n'));
  }
  return blocks;
};
