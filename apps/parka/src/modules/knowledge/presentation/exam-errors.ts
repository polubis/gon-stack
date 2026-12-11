import { examErrors } from '@/shared/knowledge-blocks/exam-parse';

const ERROR_TEXT: Record<string, string> = {
  'attempts-missing':
    'Brakuje linii `attempts:` (liczba powtórzeń, od 1 do 10).',
  'attempts-invalid':
    'Linia `attempts:` ma złą wartość. Podaj liczbę całkowitą od 1 do 10.',
  'duration-missing':
    'Brakuje linii `duration:` (czas całego egzaminu w minutach, od 1 do 240).',
  'duration-invalid':
    'Linia `duration:` ma złą wartość. Podaj minuty, liczbę całkowitą od 1 do 240.',
  'question-time-missing':
    'Brakuje linii `question-time:` (czas na pytanie w sekundach, od 5 do 600).',
  'question-time-invalid':
    'Linia `question-time:` ma złą wartość. Podaj sekundy, liczbę całkowitą od 5 do 600.',
  'questions-invalid':
    'Egzamin potrzebuje co najmniej jednego poprawnego pytania, zapisanego jak w quizie.',
};

/** Polish description of an exam definition error code. */
export const examErrorText = (code: string): string =>
  ERROR_TEXT[code] ?? 'Sprawdź blok.';

/** First problem of the exam blocks of a Markdown text, ready to show; `null` when all are fine. */
export const examProblem = (markdown: string): string | null => {
  const [first] = examErrors(markdown);
  return first
    ? `Egzamin ${first.index + 1}: ${examErrorText(first.code)}`
    : null;
};
