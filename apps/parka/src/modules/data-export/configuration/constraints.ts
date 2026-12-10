import type { Format } from '../domain/models';

export const FEATURE_NAME = 'DataExport';

export const ERROR_CODES = {
  load: 'DATA_EXPORT_LOAD',
  render: 'DATA_EXPORT_RENDER',
  download: 'DATA_EXPORT_DOWNLOAD',
} as const;

export const FORMATS: readonly Format[] = ['csv', 'pdf'];

export const FORMAT_HINTS: Record<Format, string> = {
  csv: 'Do arkusza kalkulacyjnego',
  pdf: 'Do druku i archiwum',
};
