#!/usr/bin/env node
// Polaczek: mechanical PL typography fixes. Usage: node polaczek.mjs <file|-> [--check]
// Fix mode: corrected text to stdout, changes to stderr. Check mode: findings to stdout, exit 1 if any.
// Code blocks, inline code, URLs, emails, link targets never touched.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NB = ' ';
const L = '\\p{L}';
const W = '[\\p{L}\\p{N}_]';

// Unambiguous ASCII forms only. Valid Polish words ("ze", "blad") stay out.
const DICT = Object.fromEntries(
  `nowosci nowości|produkcje produkcję|zrobilem zrobiłem|zrobilam zrobiłam|zrobilismy zrobiliśmy|dodalem dodałem|dodalismy dodaliśmy|poprawilismy poprawiliśmy|poprawilem poprawiłem|wyslalem wysłałem|wyslalismy wysłaliśmy|wyslac wysłać|usunalem usunąłem|usunelismy usunęliśmy|zmienilem zmieniłem|naprawde naprawdę|wazne ważne|wazny ważny|wazna ważna|waznie ważnie|moze może|mozna można|mozemy możemy|tez też|juz już|wiec więc|wiecej więcej|zeby żeby|zebys żebyś|bylo było|byl był|byla była|bylismy byliśmy|jestesmy jesteśmy|jestes jesteś|uzywamy używamy|uzywac używać|uzytkownik użytkownik|uzytkownika użytkownika|uzytkownicy użytkownicy|dzis dziś|dzieki dzięki|dziekuje dziękuję|czesc cześć|ktory który|ktora która|ktore które|ktorzy którzy|rowniez również|poniewaz ponieważ|wczesniej wcześniej|pozniej później|wlasnie właśnie|wlasciwie właściwie|wiadomosc wiadomość|wiadomosci wiadomości|swieta święta|zolty żółty|zrobic zrobić|prosze proszę|sprobuj spróbuj|sprobowac spróbować|zadnych żadnych|zaden żaden|zadna żadna|miec mieć|sa są|ladnie ładnie|lacznie łącznie|bledy błędy|wyslal wysłał|wyslala wysłała|dziala działa|dzialac działać|dzialaja działają|sprawdz sprawdź|sprawdzic sprawdzić`
    .split('|')
    .map((p) => p.split(' ')),
);

// Tech stem (ASCII, 3+ chars) + Polish suffix after apostrophe: branch'u -> branchu.
const SUFFIX =
  '(?:owi|ować|owałem|owaliśmy|owałam|ujemy|uje|ujesz|ach|ami|ów|om|em|ie|a|u|y|i)';

const rules = [
  {
    name: 'polish-chars',
    re: new RegExp(`(?<!${W})(${L}+)(?!${W})`, 'gu'),
    fn: (m) => {
      const low = m.toLowerCase();
      let to = DICT[low];
      if (!to && /^[a-z]{3,}(?:[iaeoyu]lismy)$/.test(low))
        to = low.replace(/lismy$/, 'liśmy');
      if (!to) return m;
      if (m === m.toUpperCase() && m.length > 1) return to.toUpperCase();
      if (m[0] !== m[0].toLowerCase()) return to[0].toUpperCase() + to.slice(1);
      return to;
    },
  },
  {
    name: 'tech-apostrophe',
    re: new RegExp(`(?<!${W})([A-Za-z]{3,})['’](${SUFFIX})(?!${W})`, 'gu'),
    fn: (_m, stem, suf) => stem + suf,
  },
  { name: 'quotes', re: /[„“”]/gu, fn: () => '"' },
  {
    name: 'dash',
    re: /[ \t]*[—–][ \t]*/gu,
    fn: (m) => (/\s/.test(m) ? ' - ' : '-'),
  },
  {
    name: 'double-space',
    re: /(?<=\S) {2,}(?=\S)/gu,
    fn: () => ' ',
    skip: (line) => line.startsWith('|'),
  },
  {
    name: 'space-before-punct',
    re: / +(?=[,;:!?]|\.(?:\s|$))/gu,
    fn: () => '',
  },
  {
    name: 'space-after-punct',
    re: new RegExp(`(?<=[,;!?])(?=${L})`, 'gu'),
    fn: () => ' ',
  },
  {
    name: 'nbsp-after-conjunction',
    re: new RegExp(
      `(?<![\\p{L}\\p{N}_])([iouwzaIOUWZA]) (?=[\\p{L}\\p{N}"(\\uE000])`,
      'gu',
    ),
    fn: (_m, c) => c + NB,
  },
];

const MASK = [
  /^(```|~~~)[\s\S]*?^\1[^\n]*$/gm,
  /`[^`\n]+`/g,
  /\]\([^)\s]*\)/g,
  /https?:\/\/[^\s)>\]]+/g,
  /[\w.+-]+@[\w-]+\.[\w.-]+/g,
];

const mask = (text) => {
  const store = [];
  let out = text;
  for (const re of MASK) {
    out = out.replace(re, (s) => `${store.push(s) - 1}`);
  }
  return { out, store };
};

const unmask = (text, store) => {
  let out = text;
  // placeholders may nest (url inside masked block never, but keep loop safe)
  for (let i = 0; i < 3 && /\d+/.test(out); i++) {
    out = out.replace(/(\d+)/g, (_m, i2) => store[Number(i2)]);
  }
  return out;
};

export const fix = (text) => {
  const { out, store } = mask(text);
  const changes = [];
  const fixed = out
    .split('\n')
    .map((line) =>
      rules.reduce((acc, r) => {
        if (r.skip?.(acc)) return acc;
        return acc.replace(r.re, (...args) => {
          const m = args[0];
          const to = r.fn(...args);
          if (to !== m) changes.push({ rule: r.name, from: m, to });
          return to;
        });
      }, line),
    )
    .join('\n');
  return { text: unmask(fixed, store), changes };
};

const show = (s) => s.replace(/ /g, '<nbsp>').replace(/\n/g, '\\n');

const main = () => {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const file = args.find((a) => a !== '--check');
  if (!file) {
    console.error('Usage: polaczek.mjs <file|-> [--check]');
    process.exit(2);
  }
  const input = readFileSync(file === '-' ? 0 : file, 'utf8');
  const { text, changes } = fix(input);
  if (check) {
    changes.forEach((c) =>
      console.log(`${c.rule}: "${show(c.from)}" -> "${show(c.to)}"`),
    );
    process.exit(changes.length ? 1 : 0);
  }
  process.stdout.write(text);
  changes.forEach((c) =>
    console.error(`${c.rule}: "${show(c.from)}" -> "${show(c.to)}"`),
  );
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
