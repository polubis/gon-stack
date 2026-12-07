export type Stage = { title: string; body: string };

const IMAGE_LINE = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/;
const SAFE_IMAGE_PROTOCOLS = new Set(['https:', 'http:']);

/** Only `http(s)` images pass: no `data:`, `javascript:` or relative URLs. */
export const safeImageSrc = (raw: string): string | undefined => {
  try {
    const url = new URL(raw);
    return SAFE_IMAGE_PROTOCOLS.has(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
};

export const imageLine = (
  line: string,
): { alt: string; src: string } | null => {
  const m = IMAGE_LINE.exec(line);
  const src = m ? safeImageSrc(m[2]!) : undefined;
  return m && src ? { alt: m[1]!, src } : null;
};

/** Splits a block by `---` lines; empty parts are dropped. */
export const splitParts = (source: string): string[] =>
  source
    .replace(/\r\n?/g, '\n')
    .split(/^\s*-{3,}\s*$/m)
    .map((part) => part.trim())
    .filter((part) => part !== '');

/** Timeline stage: first line is the title, the rest is Markdown. */
export const parseTimeline = (source: string): Stage[] =>
  splitParts(source).map((part) => {
    const [first = '', ...rest] = part.split('\n');
    return {
      title: first.replace(/^#{1,6}\s+/, '').trim(),
      body: rest.join('\n').trim(),
    };
  });
