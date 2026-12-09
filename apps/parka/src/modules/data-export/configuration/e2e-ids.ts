import type { Format } from '../domain/models';

export const DATA_EXPORT_E2E_IDS = [
  'data-export:main',
  'data-export:empty',
  'data-export:run',
  'data-export:done',
  'data-export:toast',
  'data-export:skeleton',
  'data-export:load-error',
] as const;

export type DataExportE2eId =
  (typeof DATA_EXPORT_E2E_IDS)[number] | `data-export:format:${Format}`;
