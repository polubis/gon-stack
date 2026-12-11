import {
  CUSTOM_SOUND_EXTENSIONS,
  CUSTOM_SOUND_MIME_TYPES,
  MAX_CUSTOM_SOUND_BYTES,
} from '../configuration/constraints';
import type { CustomSoundError } from './models';

/** Why a picked file cannot be a custom sound, or null when it can. */
export const validateSoundFile = (file: {
  name: string;
  type: string;
  size: number;
}): CustomSoundError | null => {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const typeOk =
    file.type === '' || CUSTOM_SOUND_MIME_TYPES.includes(file.type);
  if (!CUSTOM_SOUND_EXTENSIONS.includes(extension) || !typeOk) return 'type';
  if (file.size === 0) return 'empty';
  if (file.size > MAX_CUSTOM_SOUND_BYTES) return 'size';
  return null;
};
