import { useEffect, useId, useState } from 'react';
import DOMPurify from 'dompurify';
import { CodeBlock } from './code-block';

type Result = { key: string; src: string | null };

const FORBIDDEN_TAGS = ['script', 'foreignObject', 'iframe', 'object', 'embed'];

/** Mermaid SVG -> sanitized SVG -> inert data URL (an `<img>` never runs script or loads resources). */
const toImageSrc = (svg: string): string => {
  const clean = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: FORBIDDEN_TAGS,
    FORBID_ATTR: ['onload', 'onerror', 'onclick'],
  });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(clean)}`;
};

const isDark = () => document.documentElement.dataset.theme === 'dark';

/** Library loaded on first diagram only, so it stays out of the main bundle. */
const draw = async (id: string, code: string): Promise<string> => {
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    htmlLabels: false,
    flowchart: { htmlLabels: false, useMaxWidth: false },
    theme: isDark() ? 'dark' : 'default',
    maxTextSize: 20_000,
  });
  const { svg } = await mermaid.render(id, code);
  return toImageSrc(svg);
};

/** Mermaid diagram from a fenced ```mermaid block; invalid source falls back to plain code. */
export const MermaidBlock = ({ code }: { code: string }) => {
  const id = `mermaid-${useId().replace(/[^\w-]/g, '')}`;
  const [result, setResult] = useState<Result | null>(null);
  const key = `${isDark()}\n${code}`;

  useEffect(() => {
    let live = true;
    draw(id, code)
      .then((src) => live && setResult({ key, src }))
      .catch(() => live && setResult({ key, src: null }));
    return () => {
      live = false;
    };
  }, [id, code, key]);

  if (result?.key === key && result.src === null)
    return <CodeBlock code={code} lang="mermaid" />;

  return (
    <div className="overflow-x-auto overscroll-x-contain rounded-2xl bg-card p-3">
      {result?.key === key && result.src ? (
        <img
          src={result.src}
          alt="Diagram Mermaid"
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
