import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { download } from '../presentation/download';

const createUrl = vi.fn((_blob: Blob | MediaSource) => 'blob:file');
const revokeUrl = vi.fn();
let saved: string | undefined;

beforeEach(() => {
  saved = undefined;
  vi.stubGlobal('URL', {
    createObjectURL: createUrl,
    revokeObjectURL: revokeUrl,
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved = this.download;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  createUrl.mockClear();
  revokeUrl.mockClear();
});

describe('export download', () => {
  it('saves the file under its name', () => {
    download({ name: 'a.csv', type: 'text/csv', content: 'x;y' });

    expect(saved).toBe('a.csv');
  });

  it('keeps the type and text of the file', async () => {
    download({ name: 'a.csv', type: 'text/csv', content: 'x;y' });

    const blob = createUrl.mock.calls[0]?.[0] as Blob;
    expect(blob.type).toBe('text/csv');
    expect(await blob.text()).toBe('x;y');
  });

  it('keeps non-ASCII text intact', async () => {
    download({ name: 'a.json', type: 'application/json', content: '"zażółć"' });

    const blob = createUrl.mock.calls[0]?.[0] as Blob;
    expect(await blob.text()).toBe('"zażółć"');
  });

  it('releases the blob url and leaves no anchor behind', () => {
    download({ name: 'a.csv', type: 'text/csv', content: 'x;y' });

    expect(revokeUrl).toHaveBeenCalledWith('blob:file');
    expect(screen.queryByRole('link')).toBeNull();
  });
});
