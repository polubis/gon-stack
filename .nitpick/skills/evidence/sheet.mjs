// Page for evidence.mjs modes `compare` and `sheet`. Each image has its label
// in a strip above it, never over its pixels.

/** `parts`: { label, image, color }. `wrap` breaks them into rows. */
export function sheetPage({ parts, wrap }) {
  const escape = (s) =>
    String(s).replace(
      /[&<>]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c],
    );
  // width:0 + min-width:100%: a long label wraps instead of widening its image
  const figures = parts.map(
    ({ label, image, color }) =>
      `<figure style="margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:8px"><figcaption style="box-sizing:border-box;width:0;min-width:100%;padding:4px 8px;border-radius:6px;overflow-wrap:anywhere;background:${color}">${escape(label)}</figcaption><img alt="" src="${image}" style="display:block"></figure>`,
  );
  return `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111827;color:#fff;font:700 14px/1.2 system-ui">
<main style="display:flex;flex-wrap:${wrap ? 'wrap' : 'nowrap'};align-items:flex-start;gap:16px;padding:16px;width:${wrap ? 'fit-content' : 'max-content'}">${figures.join('')}</main>`;
}
