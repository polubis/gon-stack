import { expect, type Locator } from '@playwright/test';
import { interpreter, type CommandRegistry } from '@repo/vibe-test';
import { test, type Ctx } from '@/__e2e__/test';
import { registerAndConfirm } from '@/__e2e__/mailbox';
import { APP_ROUTER } from '@/shared/router/routes';
import { topicMore, topicPlay, topicReels } from './locators';

/**
 * Mermaid diagrams in the built app: the library loads on demand, the drawing
 * ends up in an image and a source it cannot read stays visible as code.
 */

const EMAIL = `e2e-diagrams-${Date.now()}@parka.test`;
const PASSWORD = 'secret123';
const FIRST = '1. Projects and the finance';

const fence = (code: string) => `\`\`\`mermaid\n${code}\n\`\`\``;
const REEL = [
  fence(
    'flowchart LR\n  A[Rolka] --> B{Wykres}\n  B -->|tak| C[Rysuje się]\n  B -->|nie| D[Kod]',
  ),
  fence('sequenceDiagram\n  Uczeń->>Parka: Otwiera lekcję'),
  fence('to nie jest diagram'),
  fence(
    'flowchart LR\n  accTitle: Droga lekcji\n  accDescr: Autor pisze, uczeń czyta\n  A[Autor] --> B[Uczeń]',
  ),
].join('\n\n');

const diagrams = ({ getByE2e }: Ctx) =>
  getByE2e('knowledge:viewer-stage').getByRole('img', {
    name: 'Diagram Mermaid',
  });

/** What the reader actually gets: the decoded drawing behind the image. */
const drawing = (image: Locator) =>
  image.evaluate(async (el: HTMLImageElement) => {
    await el.decode();
    const source = decodeURIComponent(el.src.slice(el.src.indexOf(',') + 1));
    // Read as plain strings: the drawing is never parsed as markup again.
    const texts = source.match(/<text\b[\s\S]*?<\/text>/g) ?? [];
    const labels = texts
      .flatMap((text) => [...text.matchAll(/>([^<>]*)</g)].map((m) => m[1]))
      .join('');
    const canvas = document.createElement('canvas');
    canvas.width = el.naturalWidth;
    canvas.height = el.naturalHeight;
    const paint = canvas.getContext('2d')!;
    paint.drawImage(el, 0, 0);
    const { data } = paint.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    let painted = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! < 255) continue;
      sum += (data[i]! + data[i + 1]! + data[i + 2]!) / 3;
      painted += 1;
    }
    return {
      labels,
      painted,
      brightness: sum / painted,
    };
  });

const commands = {
  'i write diagrams into the first reel of a lesson': async ({
    page,
    getByE2e,
    getByE2ePrefix,
  }) => {
    await topicMore(getByE2ePrefix, FIRST).click();
    await topicReels(getByE2ePrefix).click();
    await getByE2ePrefix('knowledge:reel-body:').first().fill(REEL);
    const sent = page.waitForResponse((r) => r.request().method() === 'PUT');
    await getByE2e('knowledge:reels-save').click();
    expect((await sent).ok()).toBe(true);
    await expect(getByE2e('knowledge:reels-dialog')).toBeHidden();
    await topicPlay(getByE2ePrefix, FIRST).click();
  },

  'i see the flowchart and the sequence diagram with their labels': async (
    ctx,
  ) => {
    await expect(diagrams(ctx)).toHaveCount(2);
    const flow = await drawing(diagrams(ctx).first());
    for (const label of ['Rolka', 'Wykres', 'Rysuje się', 'Kod', 'tak', 'nie'])
      expect(flow.labels).toContain(label);
    expect(flow.painted).toBeGreaterThan(0);
    const sequence = await drawing(diagrams(ctx).nth(1));
    for (const label of ['Uczeń', 'Parka', 'Otwiera lekcję'])
      expect(sequence.labels).toContain(label);
    expect(sequence.painted).toBeGreaterThan(0);
  },

  'i hear what the described diagram shows': async ({ getByE2e }) => {
    await expect(
      getByE2e('knowledge:viewer-stage').getByRole('img', {
        name: 'Droga lekcji: Autor pisze, uczeń czyta',
        exact: true,
      }),
    ).toBeVisible();
  },

  'i can still read the diagram that cannot be drawn': async ({ getByE2e }) => {
    await expect(getByE2e('knowledge:viewer-stage')).toContainText(
      'to nie jest diagram',
    );
  },

  'the diagrams fit the reel on a small phone': async (ctx) => {
    await ctx.page.setViewportSize({ width: 320, height: 640 });
    const stage = (await ctx.getByE2e('knowledge:viewer-stage').boundingBox())!;
    for (const image of await diagrams(ctx).all()) {
      await image.scrollIntoViewIfNeeded();
      const box = (await image.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(stage.x);
      expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
    }
  },

  'i get darker diagrams in dark mode': async (ctx) => {
    const light = await drawing(diagrams(ctx).first());
    // The app follows its own saved mode, not the system colour scheme.
    await ctx.page.evaluate(() => localStorage.setItem('parka:theme', 'dark'));
    await ctx.page.reload();
    await expect(diagrams(ctx)).toHaveCount(2);
    const dark = await drawing(diagrams(ctx).first());
    expect(dark.labels).toContain('Rolka');
    expect(dark.brightness).toBeLessThan(light.brightness);
  },
} satisfies CommandRegistry<Ctx>;

test.describe('knowledge diagrams', () => {
  test.setTimeout(120_000);

  test('a learner reads a lesson with diagrams', async ({ e2e }) => {
    await registerAndConfirm(e2e, EMAIL, PASSWORD);
    await e2e.page.goto(APP_ROUTER.knowledge());
    await e2e.getByE2e('knowledge:empty-demo').click();
    await interpreter(commands, e2e)(
      ['i write diagrams into the first reel of a lesson'],
      ['i see the flowchart and the sequence diagram with their labels'],
      ['i can still read the diagram that cannot be drawn'],
      ['i hear what the described diagram shows'],
      ['the diagrams fit the reel on a small phone'],
      ['i get darker diagrams in dark mode'],
    );
  });
});
