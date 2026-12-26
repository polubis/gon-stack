import {
  decodePDFRawStream,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
} from 'pdf-lib';

/** Text a PDF of `renderExpensePdf` shows, read back through its fonts' `ToUnicode` maps. */
export const pdfText = async (bytes: Uint8Array): Promise<string> => {
  const doc = await PDFDocument.load(bytes);
  const stream = (ref: unknown) =>
    Buffer.from(
      decodePDFRawStream(
        doc.context.lookup(ref as PDFRef) as PDFRawStream,
      ).decode(),
    ).toString('latin1');

  return doc
    .getPages()
    .map((page) => {
      const fonts = page.node.Resources()!.lookup(PDFName.of('Font'), PDFDict);
      const maps = new Map(
        fonts.entries().map(([name, ref]) => {
          const toUnicode = doc.context
            .lookup(ref, PDFDict)
            .get(PDFName.of('ToUnicode'));
          return [name.asString(), cmap(stream(toUnicode))];
        }),
      );
      const contents = page.node.Contents() as unknown as {
        asArray: () => PDFRef[];
      };
      let map = new Map<string, string>();

      return contents
        .asArray()
        .map(stream)
        .join('\n')
        .split('\n')
        .flatMap((line) => {
          const font = /^(\/\S+) [\d.]+ Tf$/.exec(line);
          if (font) map = maps.get(font[1])!;
          const show = /^<([0-9A-F]*)> Tj$/.exec(line);
          if (!show) return [];
          return (show[1].match(/.{4}/g) ?? [])
            .map((glyph) => map.get(glyph) ?? '')
            .join('');
        })
        .join('\n');
    })
    .join('\n');
};

const cmap = (source: string): Map<string, string> =>
  new Map(
    [...source.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(
      ([, glyph, utf16]) => [
        glyph,
        String.fromCharCode(
          ...utf16.match(/.{4}/g)!.map((h) => parseInt(h, 16)),
        ),
      ],
    ),
  );
