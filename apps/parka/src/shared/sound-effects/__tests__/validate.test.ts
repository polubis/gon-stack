import { describe, expect, it } from 'vitest';
import { MAX_CUSTOM_SOUND_BYTES } from '../configuration/constraints';
import { validateSoundFile } from '../domain/validate';

const file = (name: string, type: string, size = 1000) => ({
  name,
  type,
  size,
});

describe('custom sound validation', () => {
  it.each([
    ['mp3', file('a.mp3', 'audio/mpeg')],
    ['mp4 video container', file('a.mp4', 'video/mp4')],
    ['m4a', file('a.M4A', 'audio/mp4')],
    ['file with no reported type', file('a.mp3', '')],
    [
      'file at the size limit',
      file('a.mp3', 'audio/mpeg', MAX_CUSTOM_SOUND_BYTES),
    ],
  ])('accepts %s', (_, f) => expect(validateSoundFile(f)).toBeNull());

  it.each([
    ['wav', file('a.wav', 'audio/wav'), 'type'],
    ['image renamed to mp3', file('a.mp3', 'image/png'), 'type'],
    ['no extension', file('sound', 'audio/mpeg'), 'type'],
    ['empty', file('a.mp3', 'audio/mpeg', 0), 'empty'],
    [
      'too big',
      file('a.mp3', 'audio/mpeg', MAX_CUSTOM_SOUND_BYTES + 1),
      'size',
    ],
  ])('rejects %s', (_, f, reason) => expect(validateSoundFile(f)).toBe(reason));
});
