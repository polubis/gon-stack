import { describe, expect, it } from 'vitest';
import { slugFromLocation } from '../domain/slug';

describe('address of a shared link', () => {
  it.each([
    ['/share/kurs-sql/', '', 'kurs-sql'],
    ['/share/kurs-sql', '', 'kurs-sql'],
    ['/share/KURS-SQL/', '', 'kurs-sql'],
    ['/share/kurs-sql/?utm=1', '?utm=1', 'kurs-sql'],
    ['/share/', '?s=kurs-sql', 'kurs-sql'],
    ['/share/kurs-sql/', '?s=inny-adres', 'kurs-sql'],
  ])('reads %s%s as %s', (path, search, expected) => {
    expect(slugFromLocation(path, search)).toBe(expected);
  });

  it.each([
    ['/share/', ''],
    ['/share/ab/', ''],
    ['/share/-zly-/', ''],
    ['/share/%E0%A4%A/', ''],
    ['/share/..%2Fetc/', ''],
    ['/share/a b c/', ''],
    ['/app/knowledge/', ''],
    ['/', ''],
    ['/share/', '?s=<script>'],
  ])('finds no address in %s%s', (path, search) => {
    expect(slugFromLocation(path, search)).toBeNull();
  });
});
