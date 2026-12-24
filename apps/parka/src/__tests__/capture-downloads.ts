import { vi } from 'vitest';

type SavedFile = { name: string; blob: Blob };

/**
 * Records what the browser would save: jsdom has no object URLs and no
 * downloads. Undo with `vi.unstubAllGlobals()` and `vi.restoreAllMocks()`.
 */
export const captureDownloads = () => {
  const saved: SavedFile[] = [];
  const blobs = new Map<string, Blob>();
  const released: string[] = [];
  let failure: Error | null = null;

  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL(blob: Blob) {
        if (failure) throw failure;
        const url = `blob:file-${blobs.size + 1}`;
        blobs.set(url, blob);
        return url;
      }
      static revokeObjectURL(url: string) {
        released.push(url);
      }
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const blob = blobs.get(this.href);
    if (blob) saved.push({ name: this.download, blob });
  });

  return {
    saved,
    /** Object URLs made and not yet freed. */
    pending: () => [...blobs.keys()].filter((url) => !released.includes(url)),
    /** Makes saving fail, as a full disk would; `null` repairs it. */
    breakWith: (error: Error | null) => {
      failure = error;
    },
  };
};
