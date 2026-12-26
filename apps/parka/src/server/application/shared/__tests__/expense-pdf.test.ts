import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { EXPORT_HEADER } from '@/shared/expense-export/rows';
import { renderExpensePdf } from '../expense-pdf';
import { pdfText } from './pdf-text';

const render = (rows: string[][]) =>
  renderExpensePdf({
    rows: [EXPORT_HEADER, ...rows],
    total: '12.50',
    generatedOn: '26 grudnia 2026',
  });

const row = (merchant: string) => [
  '02.04.2025',
  merchant,
  'Spożywcze',
  '12.50',
  'Karta',
];

const pageCount = async (bytes: Uint8Array) =>
  (await PDFDocument.load(bytes)).getPageCount();

describe('expense PDF', () => {
  it('prints Polish letters, the summary and every cell', async () => {
    const text = await pdfText(await render([row('Zażółć gęślą jaźń ŁÓDŹ')]));

    expect(text).toContain('Parka — eksport danych');
    expect(text).toContain('Suma: 12.50 zł');
    expect(text).toContain('Zażółć gęślą jaźń ŁÓDŹ');
    expect(text).toContain('Spożywcze');
    expect(text).toContain('Strona 1 z 1');
  });

  it('reads letters typed as base plus accent', async () => {
    const text = await pdfText(await render([row('Żabka'.normalize('NFD'))]));

    expect(text).toContain('Żabka');
  });

  it('replaces what the font cannot draw and keeps lines inside cells', async () => {
    const text = await pdfText(await render([row('A\u0000🍕漢\nB\tC‮')]));

    expect(text).toContain('A??? B C?');
  });

  it('cuts an endless name instead of filling pages with it', async () => {
    const bytes = await render([row('x'.repeat(1_000_000))]);

    expect(await pageCount(bytes)).toBe(1);
    expect(await pdfText(bytes)).toContain('…');
  });

  it('continues on numbered pages with the header repeated', async () => {
    const bytes = await render(
      Array.from({ length: 200 }, (_, i) => row(`Sklep ${i}`)),
    );
    const pages = await pageCount(bytes);
    const text = await pdfText(bytes);

    expect(pages).toBeGreaterThan(2);
    expect(text).toContain('Sklep 199');
    expect(text).toContain(`Strona ${pages} z ${pages}`);
    expect(text.split('Metoda płatności')).toHaveLength(pages + 1);
  });
});
