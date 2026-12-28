import { File as NodeFile } from 'node:buffer';
import { vi } from 'vitest';

/**
 * Upload bodies go through Node's FormData: in Vitest's jsdom env a jsdom File
 * reaches the Request empty and the real send fails (msw 3 does send). Keeps
 * name, type and size; bytes are zeros.
 */
export const stubNodeFormData = async (): Promise<void> => {
  const Native = (await new Response(new URLSearchParams()).formData())
    .constructor as typeof FormData;
  const toNode = (value: string | Blob, fileName?: string) =>
    typeof value === 'string'
      ? value
      : (new NodeFile(
          [new Uint8Array(value.size)],
          fileName ?? (value as File).name ?? 'blob',
          { type: value.type },
        ) as unknown as Blob);
  vi.stubGlobal(
    'FormData',
    class extends Native {
      override append(name: string, value: string | Blob, fileName?: string) {
        super.append(name, toNode(value, fileName) as Blob);
      }
      override set(name: string, value: string | Blob, fileName?: string) {
        super.set(name, toNode(value, fileName) as Blob);
      }
    },
  );
};
