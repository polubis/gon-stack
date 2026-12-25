// Spreadsheets run a cell that opens like this as a formula.
const FORMULA_START = /^(\s*[=+\-@＝＋－＠]|[\t\r\n])/;
// "-12.50" is a number, not a formula.
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;
const NEEDS_QUOTES = /[;,"\t\r\n]/;

const toCell = (value: string): string => {
  const safe =
    FORMULA_START.test(value) && !PLAIN_NUMBER.test(value)
      ? `'${value}`
      : value;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

export const toCsv = (rows: string[][]): string =>
  rows.map((row) => row.map(toCell).join(';')).join('\n');
