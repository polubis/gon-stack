import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearFilterMemory,
  readFilterMemory,
  writeFilterMemory,
} from '../integration/storage';

describe('filter memory', () => {
  beforeEach(() => window.localStorage.clear());

  it('recalls no filters for a module never remembered', () => {
    expect(readFilterMemory('time').toString()).toBe('');
  });

  it('recalls the filters remembered earlier', () => {
    writeFilterMemory('time', { q: 'kawa', tag: 'work' });

    const filters = readFilterMemory('time');

    expect(filters.get('q')).toBe('kawa');
    expect(filters.get('tag')).toBe('work');
  });

  it('drops empty filters', () => {
    writeFilterMemory('time', { q: 'kawa', tag: null, note: '' });

    expect(readFilterMemory('time').toString()).toBe('q=kawa');
  });

  it('replaces the previous filters of a module', () => {
    writeFilterMemory('time', { q: 'kawa' });
    writeFilterMemory('time', { tag: 'work' });

    expect(readFilterMemory('time').toString()).toBe('tag=work');
  });

  it('keeps modules apart', () => {
    writeFilterMemory('time', { q: 'kawa' });
    writeFilterMemory('knowledge', { q: 'react' });

    expect(readFilterMemory('time').get('q')).toBe('kawa');
    expect(readFilterMemory('knowledge').get('q')).toBe('react');
  });

  it('forgets every module at once', () => {
    writeFilterMemory('time', { q: 'kawa' });
    writeFilterMemory('knowledge', { q: 'react' });

    clearFilterMemory();

    expect(readFilterMemory('time').toString()).toBe('');
    expect(readFilterMemory('knowledge').toString()).toBe('');
  });

  it('survives broken storage without throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => writeFilterMemory('time', { q: 'kawa' })).not.toThrow();
    expect(readFilterMemory('time').toString()).toBe('');

    vi.restoreAllMocks();
  });
});
