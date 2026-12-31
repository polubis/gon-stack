#!/usr/bin/env node
// Evidence runner: labeled UI image, trimmed/slowed video, or labeled sheet of
// images (compare, sheet). Usage: see SKILL.md.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  rmSync,
  copyFileSync,
  appendFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { legendPage, overlay, place } from './labels.mjs';
import { sheetPage } from './sheet.mjs';

const { values: a } = parseArgs({
  options: {
    scenario: { type: 'string' },
    mode: { type: 'string', default: 'image' }, // image | video | compare | sheet
    before: { type: 'string' }, // compare
    after: { type: 'string' }, // compare
    part: { type: 'string', multiple: true, default: [] }, // sheet: label=file
    url: { type: 'string' },
    viewport: { type: 'string', default: '390x844' },
    out: { type: 'string', default: 'evidence' },
    'out-dir': { type: 'string' },
    'playwright-from': { type: 'string', default: '.' }, // dir whose node_modules has @playwright/test
    timezone: { type: 'string', default: 'UTC' },
    locale: { type: 'string', default: 'en-US' },
    'slow-factor': { type: 'string', default: '3' },
  },
});
if (!['image', 'video', 'compare', 'sheet'].includes(a.mode))
  throw new Error('bad --mode');
const composes = a.mode === 'compare' || a.mode === 'sheet';
if (!composes && !a.scenario) throw new Error('--scenario required');
if (!composes && !a.url) throw new Error('--url required');
if (!a['out-dir']) throw new Error('--out-dir required');
if (a.mode === 'compare' && !(a.before && a.after))
  throw new Error('--before and --after required');
if (a.mode === 'sheet' && !a.part.length) throw new Error('--part required');

const outDir = resolve(a['out-dir']);
mkdirSync(outDir, { recursive: true });
const logPath = join(outDir, `${a.out}.log.txt`);
writeFileSync(logPath, '');
const [w, h] = a.viewport.split('x').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { chromium } = createRequire(
  join(resolve(a['playwright-from']), 'package.json'),
)('@playwright/test');

const COLORS = { bad: '#dc2626', good: '#16a34a', info: '#2563eb' };
const TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

// ---------- compare / sheet: existing images side by side (page: sheet.mjs) ----------
const part = (label, file, color) => {
  const type = TYPES[extname(file).toLowerCase()];
  if (!type) throw new Error(`not a png, jpg or webp: ${file}`);
  const image = `data:${type};base64,${readFileSync(file).toString('base64')}`;
  return { label, file: resolve(file), image, color };
};
const readParts = () =>
  a.mode === 'compare'
    ? [
        part('BEFORE', a.before, COLORS.bad),
        part('AFTER', a.after, COLORS.good),
      ]
    : a.part.map((value) => {
        const at = value.indexOf('=');
        if (at < 1) throw new Error(`--part needs label=file: ${value}`);
        return part(value.slice(0, at), value.slice(at + 1), COLORS.info);
      });

const compose = async (browser, parts) => {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 900 },
  });
  await page.setContent(sheetPage({ parts, wrap: a.mode === 'sheet' }));
  await page.evaluate(() =>
    Promise.all([...document.images].map((image) => image.decode())),
  );
  await page.locator('main').screenshot({ path: join(outDir, `${a.out}.png`) });
  for (const { label, file } of parts)
    appendFileSync(logPath, `${label}=${JSON.stringify(file)}\n`);
};

// ---------- labels (placement: labels.mjs) ----------
const mark = async (page, loc, caption, kind = 'good') => {
  const color = COLORS[kind] ?? COLORS.good;
  const el = await loc.first().elementHandle();
  await el.scrollIntoViewIfNeeded();
  if (!(await page.evaluate(() => Boolean(window.__hl))))
    await page.evaluate(`(${overlay})(${place})`);
  const placed = await page.evaluate(
    ([el, caption, color, anywhere]) =>
      window.__hl.mark(el, caption, color, anywhere),
    [el, caption, color, a.mode === 'video'],
  );
  if (!placed) {
    appendFileSync(
      logPath,
      `no-room-for-label=${JSON.stringify(caption)} (${a.mode === 'video' ? 'box only' : 'gutter number + legend'})\n`,
    );
  }
};
const unmark = (page) => page.evaluate(() => window.__hl?.remove());

// full page when a box is off screen; labels without room go outside the page
const shoot = async (browser, page, path) => {
  const { fullPage = false, legend = [] } =
    (await page.evaluate(() => window.__hl?.finish())) ?? {};
  const shot = await page.screenshot({ path, fullPage });
  if (!legend.length) return;
  const [width, height] = [shot.readUInt32BE(16), shot.readUInt32BE(20)]; // PNG header
  const sheet = await browser.newPage({
    viewport: { width: width + 32, height: 100 },
  });
  await sheet.setContent(
    legendPage({
      image: `data:image/png;base64,${shot.toString('base64')}`,
      width,
      height,
      legend,
    }),
  );
  await sheet.screenshot({ path, fullPage: true });
  await sheet.close();
};

// ---------- ffmpeg: trim + slow (no setpts needed: -itsscale) ----------
const findFfmpeg = () => {
  const ok = (p) => {
    try {
      execFileSync(p, ['-version'], { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };
  if (process.env.FFMPEG && ok(process.env.FFMPEG)) return process.env.FFMPEG;
  if (ok('ffmpeg')) return 'ffmpeg';
  const bases = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'),
    join(homedir(), 'Library/Caches/ms-playwright'),
    join(homedir(), '.cache/ms-playwright'),
  ].filter(Boolean);
  for (const b of bases) {
    if (!existsSync(b)) continue;
    for (const d of readdirSync(b)
      .filter((x) => x.startsWith('ffmpeg-'))
      .sort()
      .reverse()) {
      for (const f of readdirSync(join(b, d)).filter((x) =>
        x.startsWith('ffmpeg'),
      ))
        if (ok(join(b, d, f))) return join(b, d, f);
    }
  }
  return null;
};

// keep only [from, to] seconds (one re-encode; Playwright's bundled ffmpeg has no concat/setpts)
const trim = (ffmpeg, raw, from, to, dest) => {
  const enc = execFileSync(ffmpeg, ['-hide_banner', '-encoders'])
    .toString()
    .includes('libvpx-vp9')
    ? 'libvpx-vp9'
    : 'libvpx';
  execFileSync(
    ffmpeg,
    [
      '-y',
      '-ss',
      String(from),
      '-i',
      raw,
      '-t',
      String(to - from),
      '-an',
      '-c:v',
      enc,
      '-b:v',
      '2M',
      dest,
    ],
    { stdio: 'ignore' },
  );
};

// ---------- one run ----------
const run = async (browser, baseUrl, scenario) => {
  const isVideo = a.mode === 'video';
  const tmp = join(outDir, `.tmp-${a.out}`);
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    timezoneId: a.timezone,
    locale: a.locale,
    reducedMotion: isVideo ? 'no-preference' : 'reduce',
    ...(isVideo
      ? { recordVideo: { dir: tmp, size: { width: w, height: h } } }
      : {}),
  });
  const t0 = Date.now();
  const page = await ctx.newPage();
  const now = () => (Date.now() - t0) / 1000;
  let tStart = null;
  let tEnd = null;
  let rate = 1;
  let cdp;
  const setRate = async (r) => {
    rate = r;
    await (cdp ??= await ctx.newCDPSession(page)).send(
      'Animation.setPlaybackRate',
      { playbackRate: 1 / r },
    );
  };
  const factor = Number(a['slow-factor']);
  const helpers = {
    page,
    ctx,
    baseUrl,
    mark: (loc, caption, kind) => mark(page, loc, caption, kind),
    unmark: () => unmark(page),
    hold: (ms = 1500) => sleep(ms * rate),
    log: (k, v) => appendFileSync(logPath, `${k}=${JSON.stringify(v)}\n`),
    // everything before start() is dropped from the video
    start: async () => {
      tStart = now();
    },
    // run fn with animations and holds slowed by factor (video only)
    slow: async (fn, f = factor) => {
      if (!isVideo) return fn();
      await setRate(f);
      try {
        await fn();
      } finally {
        await setRate(1);
      }
    },
  };
  try {
    await page.goto(baseUrl);
    await scenario.default(helpers);
    tEnd = now();
    if (!isVideo) await shoot(browser, page, join(outDir, `${a.out}.png`));
  } finally {
    const video = page.video();
    await ctx.close();
    if (video) {
      const raw = await video.path();
      const lead = 0.3; // recording starts late, keep a little pre-roll
      const from = Math.max(0, (tStart ?? 0) - lead);
      const to = tEnd ?? from;
      const dest = join(outDir, `${a.out}.webm`);
      const ffmpeg = findFfmpeg();
      if (ffmpeg && tStart !== null) {
        trim(ffmpeg, raw, from, to, dest);
        appendFileSync(
          logPath,
          `trimmed from=${from.toFixed(1)}s to=${to.toFixed(1)}s
`,
        );
      } else {
        copyFileSync(raw, dest);
        appendFileSync(
          logPath,
          `UNTRIMMED (${ffmpeg ? 'start() not called' : 'no ffmpeg'})
`,
        );
      }
      appendFileSync(logPath, `video=${dest}\n`);
    }
    if (!process.env.KEEP) rmSync(tmp, { recursive: true, force: true });
  }
};

// ---------- main ----------
const parts = composes ? readParts() : [];
const scenario =
  !composes && (await import(pathToFileURL(resolve(a.scenario)).href));
const browser = await chromium.launch();
try {
  if (composes) await compose(browser, parts);
  else await run(browser, a.url, scenario);
  console.log(`done. log: ${logPath}`);
} finally {
  await browser.close();
}
