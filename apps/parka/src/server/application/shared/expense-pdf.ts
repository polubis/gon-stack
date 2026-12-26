import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import regularFont from './pdf-fonts/roboto-regular.ttf?inline';
import boldFont from './pdf-fonts/roboto-bold.ttf?inline';

/**
 * A4 table of expenses. Takes the rows of `toRows` (header first). Any text is
 * safe: it is normalised, cut to a bounded length and wrapped inside its cell.
 */
export const renderExpensePdf = async ({
  rows: [header, ...rows],
  total,
  generatedOn,
}: {
  rows: string[][];
  total: string;
  generatedOn: string;
}): Promise<Uint8Array<ArrayBuffer>> => {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // Embedded whole: subsetting at runtime can drop glyphs.
  const regular = await doc.embedFont(regularFont);
  const bold = await doc.embedFont(boldFont);
  doc.setTitle(TITLE, { showInWindowTitleBar: true });
  doc.setLanguage('pl-PL');
  doc.setCreator('Parka');

  const clean = cleaner(regular);
  const wrap = wrapper(regular);
  const titles = header.map((t) => clean(t));

  let page!: PDFPage;
  let y = 0;

  const write = (text: string, x: number, size = SIZE) =>
    page.drawText(text, { x, y, size, color: INK });

  const rule = () =>
    page.drawLine({
      start: { x: MARGIN, y: y - 4 },
      end: { x: PAGE_WIDTH - MARGIN, y: y - 4 },
      thickness: 0.5,
      color: LINE,
    });

  const cell = (text: string, column: number, font: PDFFont) => {
    const { x, width, right } = COLUMNS[column];
    write(
      text,
      right ? x + width - PADDING - font.widthOfTextAtSize(text, SIZE) : x,
    );
  };

  const tableHeader = () => {
    // `setFont` once per switch: passing a font to every `drawText` grows the file.
    page.setFont(bold);
    titles.forEach((title, i) => cell(title, i, bold));
    rule();
    page.setFont(regular);
    y -= LEADING + 6;
  };

  const addPage = () => {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN - SIZE;
    tableHeader();
  };

  // The first page carries the title and the summary above the table.
  page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  y = PAGE_HEIGHT - MARGIN - TITLE_SIZE;
  page.setFont(bold);
  write(TITLE, MARGIN, TITLE_SIZE);
  page.setFont(regular);
  y -= LEADING + 6;
  write(
    clean(`Wygenerowano: ${generatedOn} · Liczba wydatków: ${rows.length}`),
    MARGIN,
  );
  y -= LEADING;
  write(clean(`Suma: ${total} zł`), MARGIN);
  y -= LEADING * 2;
  tableHeader();

  for (const row of rows) {
    const cells = row.map((value, i) =>
      wrap(clean(value), COLUMNS[i].width - PADDING),
    );
    const height = Math.max(...cells.map((lines) => lines.length)) * LEADING;
    if (y - height + LEADING < BOTTOM) addPage();

    const top = y;
    cells.forEach((lines, column) => {
      y = top;
      for (const line of lines) {
        if (line) cell(line, column, regular);
        y -= LEADING;
      }
    });
    y = top - height - ROW_GAP;
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const label = `Strona ${i + 1} z ${pages.length}`;
    p.setFont(regular);
    p.drawText(label, {
      x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(label, SIZE),
      y: MARGIN / 2,
      size: SIZE,
      color: INK,
    });
  });

  // pdf-lib never hands out shared memory.
  return (await doc.save()) as Uint8Array<ArrayBuffer>;
};

const TITLE = 'Parka — eksport danych';

// PDF points.
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 36;
const BOTTOM = MARGIN + 12;
const SIZE = 9;
const TITLE_SIZE = 16;
const LEADING = 12;
const ROW_GAP = 3;
const PADDING = 8;
const INK = rgb(0.1, 0.1, 0.1);
const LINE = rgb(0.6, 0.6, 0.6);

const COLUMNS = [
  { x: 36, width: 60, right: false },
  { x: 96, width: 185, right: false },
  { x: 281, width: 115, right: false },
  { x: 396, width: 75, right: true },
  { x: 471, width: 88, right: false },
];

/** Longest cell text and tallest cell; more is cut with an ellipsis. */
const MAX_CHARS = 300;
const MAX_LINES = 8;

/** One line of glyphs the font has; anything else prints as `?`. */
const cleaner = (font: PDFFont) => {
  const known = new Set(font.getCharacterSet());

  return (value: string): string => {
    const cut = value.length > MAX_CHARS * 2;
    const chars = Array.from(
      value
        .slice(0, MAX_CHARS * 2)
        .normalize('NFC')
        .replace(/\s+/g, ' ')
        .trim(),
      (c) => (known.has(c.codePointAt(0)!) ? c : '?'),
    );
    return cut || chars.length > MAX_CHARS
      ? `${chars.slice(0, MAX_CHARS - 1).join('')}…`
      : chars.join('');
  };
};

/** Breaks at spaces, and inside a word only when it alone is too wide. */
const wrapper = (font: PDFFont) => {
  const widths = new Map<string, number>();
  const widthOf = (text: string): number => {
    let sum = 0;
    for (const c of text) {
      let width = widths.get(c);
      if (width === undefined) {
        width = font.widthOfTextAtSize(c, SIZE);
        widths.set(c, width);
      }
      sum += width;
    }
    return sum;
  };

  return (text: string, max: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const joined = line ? `${line} ${word}` : word;
      if (widthOf(joined) <= max) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const c of word) {
        if (widthOf(line + c) > max) {
          lines.push(line);
          line = '';
        }
        line += c;
      }
    }
    lines.push(line);

    return lines.length > MAX_LINES
      ? [...lines.slice(0, MAX_LINES - 1), '…']
      : lines;
  };
};
