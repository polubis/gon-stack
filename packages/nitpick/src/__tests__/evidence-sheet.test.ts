import { afterAll, describe, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const root = join(import.meta.dirname, '../../../..');
const script = join(root, '.nitpick/skills/evidence/evidence.mjs');
// an app that installs Playwright; unit test CI has no browser binaries
const playwrightFrom = join(root, 'apps/polubinski-dev');

const hasBrowser = (() => {
  try {
    const require = createRequire(join(playwrightFrom, 'package.json'));
    return existsSync(require('@playwright/test').chromium.executablePath());
  } catch {
    return false;
  }
})();

const dir = mkdtempSync(join(tmpdir(), 'evidence-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

const png = (name: string, width: number, height: number) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 0], 8); // 8-bit grayscale
  const file = join(dir, name);
  writeFileSync(
    file,
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(Buffer.alloc((width + 1) * height, 0))),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
  return file;
};

const run = (...args: string[]) =>
  execFileSync(
    process.execPath,
    [script, '--out-dir', dir, '--playwright-from', playwrightFrom, ...args],
    { stdio: 'pipe' },
  );

const sizeOf = (name: string) => {
  const file = readFileSync(join(dir, `${name}.png`));
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
};

describe('evidence compare and sheet', () => {
  test('asks for both images of a comparison', () => {
    expect(() => run('--mode', 'compare', '--before', 'a.png')).toThrow(
      '--before and --after required',
    );
  });

  test('asks for the parts of a sheet', () => {
    expect(() => run('--mode', 'sheet')).toThrow('--part required');
  });

  test('refuses a part without a label', () => {
    expect(() => run('--mode', 'sheet', '--part', 'a.png')).toThrow(
      '--part needs label=file',
    );
  });

  test('refuses a file that is not an image', () => {
    expect(() => run('--mode', 'sheet', '--part', 'A-1=notes.txt')).toThrow(
      'not a png, jpg or webp',
    );
  });

  test.skipIf(!hasBrowser)(
    'puts before and after side by side under their own labels',
    () => {
      const before = png('before.png', 300, 200);
      const after = png('after.png', 1500, 200);

      run(
        '--mode',
        'compare',
        '--before',
        before,
        '--after',
        after,
        '--out',
        'c',
      );

      const { width, height } = sizeOf('c');
      expect(width).toBe(16 + 300 + 16 + 1500 + 16);
      // taller than the images: the labels take their own space
      expect(height).toBeGreaterThan(16 + 200 + 16);
    },
    30_000,
  );

  test.skipIf(!hasBrowser)(
    'combines results in rows without scaling them',
    () => {
      const first = png('first.png', 1000, 100);
      const second = png('second.png', 1000, 100);

      run(
        '--mode',
        'sheet',
        '--part',
        `VYB-1=${first}`,
        '--part',
        `VYB-2=${second}`,
        '--out',
        's',
      );

      const { width, height } = sizeOf('s');
      expect(width).toBe(1600); // too wide for one row
      expect(height).toBeGreaterThan(2 * 100);
      expect(readFileSync(join(dir, 's.log.txt'), 'utf8')).toContain(
        `VYB-1="${first}"`,
      );
    },
    30_000,
  );

  test.skipIf(!hasBrowser)(
    'wraps a long label instead of widening its image',
    () => {
      const image = png('narrow.png', 300, 100);

      run(
        '--mode',
        'sheet',
        '--part',
        `VYB-3 ${'long note '.repeat(40)}=${image}`,
        '--out',
        'l',
      );

      expect(sizeOf('l').width).toBe(16 + 300 + 16);
    },
    30_000,
  );
});
