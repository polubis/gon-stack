import { describe, expect, it } from 'vitest';
import { examErrorMessage, examErrors, parseExam } from '../exam-parse';

const QUESTIONS =
  'type: single\nquestion: 2+2?\n- [x] 4\n- [ ] 5\n---\ntype: text\nquestion: Capital of Poland?\nanswer: Warsaw|Warszawa';

const exam = (header: string) => `${header}\n---\n${QUESTIONS}`;

describe('exam definition', () => {
  it('reads limits and questions written like a quiz', () => {
    const result = parseExam(
      exam('attempts: 3\nduration: 15\nquestion-time: 45'),
    );

    expect(result).toMatchObject({
      ok: true,
      config: { attempts: 3, durationMin: 15, questionSec: 45 },
    });
    expect(result.ok && result.items.map((i) => i.type)).toEqual([
      'single',
      'text',
    ]);
  });

  it('accepts the header in any order, any case and without a separator', () => {
    const result = parseExam(
      `Question-Time: 20\nATTEMPTS: 1\nduration: 2\n\n${QUESTIONS}`,
    );

    expect(result).toMatchObject({
      ok: true,
      config: { attempts: 1, durationMin: 2, questionSec: 20 },
    });
  });

  it.each([
    ['duration: 10\nquestion-time: 30', 'attempts-missing'],
    ['attempts: 2\nquestion-time: 30', 'duration-missing'],
    ['attempts: 2\nduration: 10', 'question-time-missing'],
  ])('refuses a missing required line (%#)', (header, code) => {
    const result = parseExam(exam(header));

    expect(result).toMatchObject({ ok: false, code });
    expect(!result.ok && result.message).toContain('needs');
  });

  it.each([
    ['attempts: 0\nduration: 10\nquestion-time: 30', 'attempts-invalid'],
    ['attempts: 11\nduration: 10\nquestion-time: 30', 'attempts-invalid'],
    ['attempts: two\nduration: 10\nquestion-time: 30', 'attempts-invalid'],
    ['attempts: 2\nduration: 0\nquestion-time: 30', 'duration-invalid'],
    ['attempts: 2\nduration: 241\nquestion-time: 30', 'duration-invalid'],
    ['attempts: 2\nduration: 10\nquestion-time: 4', 'question-time-invalid'],
    ['attempts: 2\nduration: 10\nquestion-time: 1.5', 'question-time-invalid'],
  ])('refuses an out of range value (%#)', (header, code) => {
    const result = parseExam(exam(header));

    expect(result).toMatchObject({ ok: false, code });
    expect(!result.ok && result.message).toContain('is not valid');
  });

  it('refuses a question time longer than the whole exam', () => {
    const result = parseExam(
      exam('attempts: 2\nduration: 1\nquestion-time: 61'),
    );

    expect(result).toMatchObject({ ok: false, code: 'question-time-invalid' });
    expect(!result.ok && result.message).toContain(
      'longer than the whole exam',
    );
  });

  it('refuses an exam with no valid question', () => {
    const result = parseExam(
      'attempts: 2\nduration: 10\nquestion-time: 30\n---\ntype: single\nquestion: Broken?\n- [ ] a\n- [ ] b',
    );

    expect(result).toMatchObject({ ok: false, code: 'questions-invalid' });
  });

  it('lists every invalid exam block of a reel body with its position', () => {
    const good =
      '```exam\n' +
      exam('attempts: 2\nduration: 5\nquestion-time: 30') +
      '\n```';
    const bad = '~~~exam\n' + exam('duration: 5\nquestion-time: 30') + '\n~~~';
    const body = `Intro\n\n${good}\n\n${bad}\n\n\`\`\`quiz\n${QUESTIONS}\n\`\`\``;

    expect(examErrors(body)).toEqual([
      expect.objectContaining({ index: 1, code: 'attempts-missing' }),
    ]);
    expect(examErrorMessage(body)).toContain('Exam block 2');
    expect(examErrorMessage(good)).toBeNull();
  });

  it('ignores an exam fence that sits inside another code block', () => {
    const body = '````markdown\n```exam\nnothing\n```\n````';

    expect(examErrors(body)).toEqual([]);
  });
});
