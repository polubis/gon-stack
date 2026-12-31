// Label placement for evidence.mjs. Both functions are sent to the page as
// source text, so each must stay self-contained. Rects are { x, y, w, h }.

/**
 * Free spot for a label next to its box: above, below, right, left, then inside.
 * Never overlaps `obstacles`; `avoid` is skipped too while another spot exists.
 * `anywhere` falls back to the nearest free spot in `bounds`. None -> null.
 */
export function place({
  box,
  size,
  obstacles,
  bounds,
  avoid = [],
  anywhere = false,
}) {
  const { w, h } = size;
  const gap = 2;
  const step = 4;
  const hit = (x, y, r) =>
    x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y;
  const fits = (x, y) =>
    x >= bounds.x &&
    y >= bounds.y &&
    x + w <= bounds.x + bounds.w &&
    y + h <= bounds.y + bounds.h;
  const range = (from, to) => {
    const out = [];
    for (let v = from; v < to; v += step) out.push(v);
    out.push(Math.max(from, to));
    return out;
  };
  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
  const xs = range(box.x, box.x + box.w - w).map((x) =>
    clamp(x, bounds.x, bounds.x + bounds.w - w),
  );
  const ys = range(box.y, box.y + box.h - h).map((y) =>
    clamp(y, bounds.y, bounds.y + bounds.h - h),
  );
  const inner = 5; // clear of the box border
  const inside = [];
  if (w + 2 * inner <= box.w && h + 2 * inner <= box.h) {
    for (const y of range(box.y + inner, box.y + box.h - h - inner))
      for (const x of range(box.x + inner, box.x + box.w - w - inner).reverse())
        inside.push([x, y]);
  }
  const adjacent = [
    ...xs.map((x) => [x, box.y - h - gap]),
    ...xs.map((x) => [x, box.y + box.h + gap]),
    ...ys.map((y) => [box.x + box.w + gap, y]),
    ...ys.map((y) => [box.x - w - gap, y]),
    ...inside,
  ];
  for (const blocked of [[...obstacles, ...avoid], obstacles]) {
    const spot = adjacent.find(
      ([x, y]) => fits(x, y) && !blocked.some((r) => hit(x, y, r)),
    );
    if (spot) return { x: spot[0], y: spot[1] };
  }
  if (!anywhere) return null;
  let best = null;
  let bestDistance = Infinity;
  for (const y of range(bounds.y, bounds.y + bounds.h - h)) {
    for (const x of range(bounds.x, bounds.x + bounds.w - w)) {
      const distance = Math.hypot(
        x + w / 2 - (box.x + box.w / 2),
        y + h / 2 - (box.y + box.h / 2),
      );
      if (
        distance < bestDistance &&
        fits(x, y) &&
        !obstacles.some((r) => hit(x, y, r))
      ) {
        best = { x, y };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/**
 * Installs `window.__hl` in the page. Boxes live in document coordinates and
 * follow their element on every frame, so scrolling cannot detach them.
 */
export function overlay(place) {
  const root = document.createElement('div');
  root.style.cssText =
    'position:absolute;left:0;top:0;overflow:clip;pointer-events:none;z-index:2147483647';
  document.documentElement.append(root);
  const marks = [];

  const resize = () => {
    const d = document.documentElement;
    root.style.width = `${Math.max(d.clientWidth, d.scrollWidth)}px`;
    root.style.height = `${Math.max(d.clientHeight, d.scrollHeight)}px`;
  };
  const move = (node, x, y) => {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
  };
  const follow = (m) => {
    const r = m.el.getBoundingClientRect();
    if (m.el.isConnected && (r.width || r.height)) {
      m.rect = {
        x: r.left + scrollX - 4,
        y: r.top + scrollY - 4,
        w: r.width + 8,
        h: r.height + 8,
      };
    }
    move(m.box, m.rect.x, m.rect.y);
    m.box.style.width = `${m.rect.w}px`;
    m.box.style.height = `${m.rect.h}px`;
    if (m.offset) move(m.tag, m.rect.x + m.offset.x, m.rect.y + m.offset.y);
  };
  const frame = () => {
    if (!root.isConnected) return;
    resize();
    marks.forEach(follow);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // content scrolled inside a container can slide under a video label: place again
  let again;
  let relayout = () => {};
  const onScroll = ({ target }) => {
    if (target === document) return;
    clearTimeout(again);
    again = setTimeout(() => relayout(), 100);
  };
  addEventListener('scroll', onScroll, true);

  // text lines, media and controls: what a label must not cover
  const content = () => {
    const rects = [];
    const add = (r) => {
      if (r.width > 1 && r.height > 1)
        rects.push({
          x: r.left + scrollX,
          y: r.top + scrollY,
          w: r.width,
          h: r.height,
        });
    };
    const visible = (el) =>
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!node.textContent.trim() || !visible(parent)) continue;
      const own = parent.getBoundingClientRect();
      if (own.width === 1 && own.height === 1) continue; // screen-reader only
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) add(r);
    }
    for (const el of document.body.querySelectorAll(
      'img, svg, canvas, video, iframe, input, select, textarea, button',
    )) {
      const r = el.getBoundingClientRect();
      // a huge one is a backdrop, not something to read
      if (visible(el) && r.width * r.height < (innerWidth * innerHeight) / 2)
        add(r);
    }
    return rects;
  };

  const viewport = () => ({
    x: scrollX,
    y: scrollY,
    w: document.documentElement.clientWidth,
    h: innerHeight,
  });
  const page = () => ({
    x: 0,
    y: 0,
    w: parseFloat(root.style.width),
    h: parseFloat(root.style.height),
  });

  const layout = (bounds, { anywhere, fresh }) => {
    resize();
    marks.forEach(follow);
    const obstacles = content();
    const taken = [];
    for (const m of marks) {
      m.tag.style.display = 'block';
      move(m.tag, 0, 0); // measure unsqueezed
      const size = { w: m.tag.offsetWidth, h: m.tag.offsetHeight };
      const old = !fresh &&
        m.offset && { x: m.rect.x + m.offset.x, y: m.rect.y + m.offset.y };
      const keep =
        old &&
        ![...obstacles, ...taken].some(
          (r) =>
            old.x < r.x + r.w &&
            old.x + size.w > r.x &&
            old.y < r.y + r.h &&
            old.y + size.h > r.y,
        );
      const avoid = marks.filter((o) => o !== m).map((o) => o.rect);
      const spot = keep
        ? old
        : place({
            box: m.rect,
            size,
            obstacles: [...obstacles, ...taken],
            bounds,
            avoid,
            anywhere,
          });
      m.offset = spot && { x: spot.x - m.rect.x, y: spot.y - m.rect.y };
      m.tag.style.display = spot ? 'block' : 'none';
      if (!spot) continue;
      move(m.tag, spot.x, spot.y);
      taken.push({ x: spot.x, y: spot.y, ...size });
    }
  };

  window.__hl = {
    /** Returns false when no free spot is left for the label. */
    mark(el, caption, color, anywhere) {
      const box = document.createElement('div');
      box.style.cssText = `position:absolute;box-sizing:border-box;border:3px solid ${color};border-radius:8px`;
      const tag = document.createElement('div');
      tag.textContent = `${marks.length + 1}. ${caption}`;
      tag.style.cssText = `position:absolute;width:max-content;max-width:min(260px,95vw);background:${color};color:#fff;font:700 14px/1.2 system-ui;padding:4px 8px;border-radius:6px`;
      root.append(box, tag);
      const m = {
        el,
        caption,
        color,
        box,
        tag,
        rect: { x: 0, y: 0, w: 0, h: 0 },
        offset: null,
      };
      marks.push(m);
      resize();
      // video keeps labels on screen; an image can use the whole page
      const run = () =>
        layout(anywhere ? viewport() : page(), { anywhere, fresh: false });
      if (anywhere) relayout = run;
      run();
      return Boolean(m.offset);
    },
    /** Final image layout. `legend` lists marks whose label found no free spot. */
    finish() {
      marks.forEach(follow);
      const view = viewport();
      const fullPage = marks.some(
        ({ rect: r }) =>
          r.y + 4 < view.y ||
          r.y + r.h - 4 > view.y + view.h ||
          r.x + r.w - 4 > view.x + view.w,
      );
      if (fullPage) scrollTo({ left: 0, top: 0, behavior: 'instant' });
      resize();
      layout(fullPage ? page() : viewport(), { anywhere: false, fresh: true });
      const legend = marks.flatMap((m, i) =>
        m.offset
          ? []
          : [
              {
                n: i + 1,
                caption: m.caption,
                color: m.color,
                y: m.rect.y - (fullPage ? 0 : scrollY),
              },
            ],
      );
      return { fullPage, legend };
    },
    remove() {
      removeEventListener('scroll', onScroll, true);
      clearTimeout(again);
      root.remove();
      delete window.__hl;
    },
  };
}

/** HTML that shows the screenshot with numbers in a left gutter and captions below. */
export function legendPage({ image, width, height, legend }) {
  const escape = (s) =>
    String(s).replace(
      /[&<>]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c],
    );
  const gutter = 32;
  let last = -Infinity;
  const numbers = [...legend]
    .sort((a, b) => a.y - b.y)
    .map(({ n, color, y }) => {
      last = Math.max(last + 26, Math.min(Math.max(0, y), height - 24));
      return `<b style="position:absolute;left:4px;top:${last}px;width:24px;height:24px;border-radius:6px;text-align:center;line-height:24px;background:${color}">${n}</b>`;
    });
  const rows = legend.map(
    ({ n, caption, color }) =>
      `<p style="margin:0 0 4px;padding:4px 8px;border-radius:6px;background:${color}">${n}. ${escape(caption)}</p>`,
  );
  return `<!doctype html><meta charset="utf-8"><body style="margin:0;width:${width + gutter}px;background:#111827;color:#fff;font:700 14px/1.2 system-ui">
<div style="position:relative;height:${height}px">${numbers.join('')}<img alt="" src="${image}" style="position:absolute;left:${gutter}px;top:0"></div>
<div style="padding:8px">${rows.join('')}</div>`;
}
