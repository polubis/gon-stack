import {
  quizErrors,
  type QuizErrorCode,
} from '@/shared/knowledge-blocks/quiz-parse';
import { examProblem } from './exam-errors';

const QUIZ_ERROR_TEXT: Record<QuizErrorCode, string> = {
  'question-missing': 'Brakuje linii `question:`.',
  'type-invalid': 'Linia `type:` musi mieć wartość text, single albo multiple.',
  'answer-missing': 'Pytanie typu text potrzebuje linii `answer:`.',
  'options-too-few':
    'Potrzebne są co najmniej dwie opcje: `- [x] dobra`, `- [ ] zła`.',
  'correct-missing': 'Zaznacz poprawną opcję jako `[x]`.',
  'correct-multiple': 'Typ single dopuszcza tylko jedno `[x]`.',
};

/** First broken quiz or exam block of a Markdown text, ready to show; `null` when all are fine. */
export const blockProblem = (markdown: string): string | null => {
  const [quiz] = quizErrors(markdown);
  return quiz
    ? `Quiz ${quiz.index + 1}, pytanie ${quiz.question + 1}: ${QUIZ_ERROR_TEXT[quiz.code]}`
    : examProblem(markdown);
};
