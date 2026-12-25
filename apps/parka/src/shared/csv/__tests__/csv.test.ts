import { describe, expect, it } from 'vitest';
import { toCsv } from '../csv';

describe('CSV text', () => {
  it('joins cells with semicolons and rows with new lines', () => {
    expect(
      toCsv([
        ['Data', 'Sklep'],
        ['02.04.2025', 'Żabka Nano'],
      ]),
    ).toBe('Data;Sklep\n02.04.2025;Żabka Nano');
  });

  it.each([
    ['semicolon', 'Tom; Jerry', '"Tom; Jerry"'],
    ['comma', 'Tom, Jerry', '"Tom, Jerry"'],
    ['tab', 'Tom\tJerry', '"Tom\tJerry"'],
    ['new line', 'Tom\nJerry', '"Tom\nJerry"'],
    ['carriage return', 'Tom\r\nJerry', '"Tom\r\nJerry"'],
    ['quote', 'Bar "Mleczny"', '"Bar ""Mleczny"""'],
  ])('keeps a %s inside its cell', (_, value, cell) => {
    expect(toCsv([[value, 'x']])).toBe(`${cell};x`);
  });

  it.each([
    ['=1+1', "'=1+1"],
    ['+48 600', "'+48 600"],
    ['-2+3', "'-2+3"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['  =1+1', "'  =1+1"],
    ['＝1+1', "'＝1+1"],
    ['\tShop', '"\'\tShop"'],
    ['\nShop', '"\'\nShop"'],
    ['=HYPERLINK("u";"x")', '"\'=HYPERLINK(""u"";""x"")"'],
  ])('shows %j as text, not as a formula', (value, cell) => {
    expect(toCsv([[value]])).toBe(cell);
  });

  it.each(['-12.50', '-3', '0.00'])('keeps the number %s as is', (value) => {
    expect(toCsv([[value]])).toBe(value);
  });
});
