import { useEffect, useId, useState } from 'react';
import DOMPurify from 'dompurify';
import { CodeBlock } from './code-block';

type Image = { src: string; alt: string };
type Result = { key: string; image: Image | null };

const FORBIDDEN_TAGS = ['script', 'foreignObject', 'iframe', 'object', 'embed'];

const FALLBACK_ALT = 'Diagram Mermaid';

/** `accTitle` / `accDescr` land in the root <title> / <desc>. Deeper <title>s are node tooltips. */
const toAlt = (svg: string): string => {
  const doc = new DOMParser().parseFromString(svg, 'text/html');
  const text = ['title', 'desc']
    .map((tag) => doc.querySelector(`body > svg > ${tag}`)?.textContent)
    .map((value) => value?.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(': ');
  return text || FALLBACK_ALT;
};

/** Mermaid SVG -> sanitized SVG -> inert data URL (an `<img>` never runs script or loads resources). */
const toImage = (svg: string): Image => {
  const clean = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: ['onload', 'onerror', 'onclick'],
  });
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`,
    alt: toAlt(clean),
  };
};

const isDark = () => document.documentElement.dataset.theme === 'dark';

/** Library loaded on first diagram only, so it stays out of the main bundle. */
const draw = async (id: string, code: string): Promise<Image> => {
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    flowchart: { useMaxWidth: false },
    theme: isDark() ? 'dark' : 'default',
    maxTextSize: 20_000,
  });
  const { svg } = await mermaid.render(id, code);
  return toImage(svg);
};

/** Mermaid diagram from a fenced ```mermaid block; invalid source falls back to plain code. */
export const MermaidBlock = ({ code }: { code: string }) => {
  const id = `mermaid-${useId().replace(/[^\w-]/g, '')}`;
  const [result, setResult] = useState<Result | null>(null);
  const key = `${isDark()}\n${code}`;

  useEffect(() => {
    let live = true;
    draw(id, code)
      .then((image) => live && setResult({ key, image }))
      .catch(() => live && setResult({ key, image: null }));
    return () => {
      live = false;
    };
  }, [id, code, key]);

  if (result?.key === key && result.image === null)
    return <CodeBlock code={code} lang="mermaid" />;

  return (
    <div className="overflow-x-auto overscroll-x-contain rounded-2xl bg-card p-3">
      {result?.key === key && result.image ? (
        <img
          src={result.image.src}
          alt={result.image.alt}
          className="mx-auto h-auto max-w-full"
        />
      ) : (
        <div
          role="status"
          aria-label="Ładowanie diagramu"
          className="h-32 animate-pulse rounded-xl bg-track motion-reduce:animate-none"
        />
      )}
    </div>
  );
};
