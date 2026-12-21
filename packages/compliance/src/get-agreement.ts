import {
  readRecord,
  type AgreementType,
  type StorageConfig,
} from './agreement.js';

/**
 * Light reader: no DOM building, safe to call anywhere. `necessary` is always
 * granted; an optional type is granted only after a valid, unexpired choice.
 */
export const getAgreement = <T extends AgreementType>(
  type: NoInfer<T>,
  storage: StorageConfig<T>,
): boolean => {
  if (type === 'necessary') return true;

  return readRecord(storage)?.preferences[type] === true;
};
