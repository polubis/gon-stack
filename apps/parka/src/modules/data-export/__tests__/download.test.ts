import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureDownloads } from '@/__tests__/capture-downloads';
import { download } from '../presentation/download';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('export file saving', () => {
  it.each([
    { name: 'a.csv', type: 'text/csv', content: 'x;y' },
    { name: 'a.json', type: 'application/json', content: '"zażółć"' },
  ])('saves $name with its type and text', async (file) => {
    const downloads = captureDownloads();

    download(file);

    const [saved] = downloads.saved;
    expect({
      name: saved.name,
      type: saved.blob.type,
      content: await saved.blob.text(),
    }).toEqual(file);
  });

  it('frees the object URL and leaves no link on the page', () => {
    const downloads = captureDownloads();

    download({ name: 'a.csv', type: 'text/csv', content: 'x;y' });

    expect(downloads.pending()).toEqual([]);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('tells the caller when the file cannot be created', () => {
    const downloads = captureDownloads();
    downloads.breakWith(new Error('disk full'));

    expect(() =>
      download({ name: 'a.csv', type: 'text/csv', content: 'x;y' }),
    ).toThrow('disk full');
    expect(downloads.saved).toEqual([]);
  });
});
