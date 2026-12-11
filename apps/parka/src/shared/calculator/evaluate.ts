/** `null` = the text is not a complete, finite arithmetic expression. */
export type Evaluation = number | null;

type Token = number | '+' | '-' | '*' | '/' | '(' | ')';

const SYMBOLS: Record<string, Token> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '*': '*',
  '×': '*',
  x: '*',
  '/': '/',
  '÷': '/',
  '(': '(',
  ')': ')',
};

const tokenize = (text: string): Token[] | null => {
  const tokens: Token[] = [];
  const re = /\s*(?:(\d+(?:[.,]\d+)?|[.,]\d+)|(.))/y;
  while (re.lastIndex < text.length) {
    const m = re.exec(text);
    if (!m) break;
    if (m[1] !== undefined) tokens.push(Number(m[1].replace(',', '.')));
    else if (m[2] !== undefined && m[2].trim() !== '') {
      const symbol = SYMBOLS[m[2]];
      if (symbol === undefined) return null;
      tokens.push(symbol);
    }
  }
  return tokens;
};

/**
 * Evaluates `+ - × ÷ ( )` with precedence, unary minus and `,` or `.` decimals.
 * Hand-written parser: no `eval`.
 */
export const evaluate = (text: string): Evaluation => {
  const tokens = tokenize(text);
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;

  const factor = (): number | null => {
    const t = tokens[pos++];
    if (typeof t === 'number') return t;
    if (t === '-') {
      const v = factor();
      return v === null ? null : -v;
    }
    if (t === '+') return factor();
    if (t === '(') {
      const v = sum();
      if (v === null || tokens[pos++] !== ')') return null;
      return v;
    }
    return null;
  };

  const product = (): number | null => {
    let left = factor();
    while (left !== null && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = factor();
      if (right === null) return null;
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const sum = (): number | null => {
    let left = product();
    while (left !== null && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = product();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const result = sum();
  return result !== null && pos === tokens.length && Number.isFinite(result)
    ? result
    : null;
};

/** Result as field text: float noise trimmed, `integer` rounds to whole. */
export const formatResult = (value: number, integer: boolean): string =>
  String(
    integer ? Math.round(value) : Math.round(value * 1_000_000) / 1_000_000,
  );
