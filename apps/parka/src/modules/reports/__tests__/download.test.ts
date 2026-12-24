import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureDownloads } from '@/__tests__/capture-downloads';
import { downloadBlob } from '../presentation/download';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('report file saving', () => {
  it.each([
    ['report.csv', 'text/csv', 'a;b'],
    ['report.json', 'application/json', '{"a":"zażółć"}'],
    ['empty.txt', 'text/plain', ''],
  ])('saves %s with its type and text', async (name, type, content) => {
    const downloads = captureDownloads();

    downloadBlob(name, type, content);

    expect(downloads.saved).toHaveLength(1);
    const [file] = downloads.saved;
    expect([file.name, file.blob.type, await file.blob.text()]).toEqual([
      name,
      type,
      content,
    ]);
  });

  it('frees the object URL and leaves no link on the page', () => {
    const downloads = captureDownloads();

    downloadBlob('report.csv', 'text/csv', 'a;b');

    expect(downloads.pending()).toEqual([]);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('saves every call as its own file', () => {
    const downloads = captureDownloads();

    downloadBlob('a.csv', 'text/csv', '1');
    downloadBlob('b.csv', 'text/csv', '2');

    expect(downloads.saved.map((file) => file.name)).toEqual([
      'a.csv',
      'b.csv',
    ]);
  });
});
