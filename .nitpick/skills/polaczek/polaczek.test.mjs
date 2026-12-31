import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fix } from './polaczek.mjs';

const NB = '\u00A0';
const run = (s) => fix(s).text;

test('adds missing Polish characters from dictionary and -lismy verbs', () => {
  assert.equal(
    run('Zrobilem deploy na produkcje.'),
    'Zrobiłem deploy na produkcję.',
  );
  assert.equal(
    run('commitowalismy i zmergowalismy'),
    `commitowaliśmy i${NB}zmergowaliśmy`,
  );
  assert.equal(run('NAPRAWDE wazne'), 'NAPRAWDĘ ważne');
});

test('keeps valid Polish words that only look like ASCII forms', () => {
  assert.equal(
    run('Jedziemy ze szkoły, blad w oknie'),
    `Jedziemy ze szkoły, blad w${NB}oknie`,
  );
});

test('removes apostrophe from inflected tech terms', () => {
  assert.equal(
    run("do pull request'a i w branch'u"),
    `do pull requesta i${NB}w${NB}branchu`,
  );
});

test('leaves English contractions alone', () => {
  assert.equal(run("it's don't we're"), "it's don't we're");
});

test('fixes spaces around punctuation', () => {
  assert.equal(run('kod ,zobacz to . Koniec ?'), 'kod, zobacz to. Koniec?');
  assert.equal(run('a  b   c'), `a${NB}b c`);
});

test('uses non-breaking space after one-letter words', () => {
  assert.equal(run('Wczoraj o 9 w biurze'), `Wczoraj o${NB}9 w${NB}biurze`);
});

test('normalizes quotes and dashes', () => {
  assert.equal(run('to „hotfix” — teraz 10–20'), 'to "hotfix" - teraz 10-20');
});

test('does not touch inline code, fenced code, URLs, links and emails', () => {
  const src = [
    'Uzywamy `git  rebase ,x` oraz https://example.com/a_b?x=1 , mail a.b@ex.com',
    '[docs](https://example.com/produkcje) tez',
    '```js',
    'const s = "zrobilem  ,  w x";',
    '```',
    '',
  ].join('\n');
  const out = run(src).split('\n');
  assert.equal(
    out[0],
    `Używamy \`git  rebase ,x\` oraz https://example.com/a_b?x=1, mail a.b@ex.com`,
  );
  assert.equal(out[1], '[docs](https://example.com/produkcje) też');
  assert.deepEqual(out.slice(2), [
    '```js',
    'const s = "zrobilem  ,  w x";',
    '```',
    '',
  ]);
});

test('keeps dotfiles, decimals, leading indent and trailing line-break spaces', () => {
  const src = '  plik .env i 3,14 oraz 12:30  \n- punkt';
  assert.equal(run(src), `  plik .env i${NB}3,14 oraz 12:30  \n- punkt`);
});

test('keeps table rows aligned', () => {
  assert.equal(run('| a  | b  |'), '| a  | b  |');
});

test('clean text yields no changes (idempotent)', () => {
  const clean = `Zrobiłem deploy w${NB}piątek.`;
  assert.deepEqual(fix(clean).changes, []);
  assert.equal(
    run(run('Zrobilem deploy w piatek , ok')),
    run('Zrobilem deploy w piatek , ok'),
  );
});

test('fixes common verbs missing Polish characters', () => {
  assert.equal(run('Wyslal i dziala, sprawdz'), `Wysłał i${NB}działa, sprawdź`);
});
