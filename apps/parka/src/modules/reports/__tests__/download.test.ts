import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadBlob } from '../presentation/download';

const createUrl = vi.fn((_blob: Blob) => 'blob:report');
const revokeUrl = vi.fn();
let saved: { name: string; href: string } | null;

beforeEach(() => {
  saved = null;
  vi.stubGlobal('URL', {
    createObjectURL: createUrl,
    revokeObjectURL: revokeUrl,
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved = { name: this.download, href: this.href };
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  createUrl.mockClear();
  revokeUrl.mockClear();
});

describe('reports download', () => {
  it('saves the content under the given name', () => {
    downloadBlob('report.csv', 'text/csv', 'a;b');

    expect(saved).toEqual({ name: 'report.csv', href: 'blob:report' });
  });

  it.each([
    ['report.csv', 'text/csv', 'a;b'],
    ['report.json', 'application/json', '{"a":1}'],
    ['empty.txt', 'text/plain', ''],
  ])('keeps the type and text of %s', async (name, type, content) => {
    downloadBlob(name, type, content);

    const blob = createUrl.mock.calls[0]?.[0] as Blob;
    expect(blob.type).toBe(type);
    expect(await blob.text()).toBe(content);
  });

  it('frees the link and leaves no anchor behind', () => {
    downloadBlob('report.csv', 'text/csv', 'a;b');

    expect(revokeUrl).toHaveBeenCalledWith('blob:report');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('saves every call as its own file', () => {
    downloadBlob('a.csv', 'text/csv', '1');
    const first = saved;
    downloadBlob('b.csv', 'text/csv', '2');

    expect(first?.name).toBe('a.csv');
    expect(saved?.name).toBe('b.csv');
    expect(createUrl).toHaveBeenCalledTimes(2);
    expect(revokeUrl).toHaveBeenCalledTimes(2);
  });
});
