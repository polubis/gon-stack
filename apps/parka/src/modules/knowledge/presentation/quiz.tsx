import { CircleCheck, CircleX } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { ClearableInput } from '@/shared/ui/clearable';
import {
  normalizeAnswer,
  type QuizItem,
} from '@/shared/knowledge-blocks/quiz-parse';
import { REEL_MAX_LENGTH } from '../configuration/constraints';

/** Whether an answer (text, or picked option indexes) solves the item. */
export const isCorrect = (
  item: QuizItem,
  answer: string | number[],
): boolean => {
  if (item.type === 'text')
    return (
      typeof answer === 'string' &&
      item.answers.includes(normalizeAnswer(answer))
    );
  if (typeof answer === 'string') return false;
  const expected = item.options.flatMap((o, at) => (o.correct ? [at] : []));
  return (
    expected.length === answer.length &&
    expected.every((at) => answer.includes(at))
  );
};

/**
 * Input of one question: a text field, radios or checkboxes. Options are shown
 * in random order; `picked` and `onToggle` keep their positions in the source.
 */
export const AnswerFields = ({
  item,
  number,
  text,
  picked,
  onText,
  onToggle,
  disabled,
}: {
  item: QuizItem;
  number: number;
  text: string;
  picked: number[];
  onText: (value: string) => void;
  onToggle: (at: number) => void;
  disabled?: boolean;
}) => {
  const id = useId();
  return (
    <>
      {item.type === 'text' ? (
        <ClearableInput
          type="text"
          // An accepted answer sits in the reel body, so it is never longer.
          maxLength={REEL_MAX_LENGTH}
          value={text}
          disabled={disabled}
          aria-label={`Odpowiedź ${number}`}
          autoComplete="off"
          onChange={(e) => onText(e.target.value)}
        />
      ) : (
        <Choices
          // Edited options (a live preview) get a fresh order of their own.
          key={item.options.map((o) => o.text).join('\n')}
          type={item.type}
          options={item.options}
          name={`${id}-q`}
          picked={picked}
          onToggle={onToggle}
          disabled={disabled}
        />
      )}
    </>
  );
};

/** Positions 0..length-1 in random order (Fisher-Yates). */
const shuffledPositions = (length: number): number[] => {
  const order = Array.from({ length }, (_, at) => at);
  for (let last = length - 1; last > 0; last--) {
    const other = Math.floor(Math.random() * (last + 1));
    [order[last], order[other]] = [order[other]!, order[last]!];
  }
  return order;
};

/** The order is drawn once per mount, so it never moves under the reader. */
const Choices = ({
  type,
  options,
  name,
  picked,
  onToggle,
  disabled,
}: {
  type: 'single' | 'multiple';
  options: Extract<QuizItem, { options: unknown }>['options'];
  name: string;
  picked: number[];
  onToggle: (at: number) => void;
  disabled?: boolean;
}) => {
  const [order] = useState(() => shuffledPositions(options.length));
  return order.map((at) => (
    <label
      key={at}
      className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 hover:bg-hover-soft"
    >
      <input
        type={type === 'single' ? 'radio' : 'checkbox'}
        name={name}
        checked={picked.includes(at)}
        disabled={disabled}
        onChange={() => onToggle(at)}
        className="size-4 shrink-0 accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      />
      <span className="min-w-0 break-words">{options[at]!.text}</span>
    </label>
  ));
};

const QuizQuestion = ({ item, number }: { item: QuizItem; number: number }) => {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const answer = item.type === 'text' ? text : picked;
  const empty = item.type === 'text' ? text.trim() === '' : picked.length === 0;

  const change = (next: () => void) => {
    next();
    setResult(null);
  };
  const toggle = (at: number) =>
    change(() =>
      setPicked((prev) =>
        item.type === 'single'
          ? [at]
          : prev.includes(at)
            ? prev.filter((p) => p !== at)
            : [...prev, at],
      ),
    );

  const check = (event: FormEvent) => {
    event.preventDefault();
    if (!empty) setResult(isCorrect(item, answer));
  };

  return (
    <form onSubmit={check} className="min-w-0">
      <fieldset className="flex min-w-0 flex-col gap-2 rounded-2xl border border-line p-3">
        <legend className="max-w-full break-words px-1 font-semibold">
          {number}. {item.question}
        </legend>
        <AnswerFields
          item={item}
          number={number}
          text={text}
          picked={picked}
          onText={(value) => change(() => setText(value))}
          onToggle={toggle}
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={empty}
            className="rounded-full bg-brand px-4 py-1.5 text-on-brand disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Sprawdź
          </button>
          <p role="status" className="flex items-center gap-1 text-sm">
            {result === true && (
              <>
                <CircleCheck aria-hidden className="size-4 text-brand" />
                <span className="text-brand-dark">Poprawna odpowiedź</span>
              </>
            )}
            {result === false && (
              <>
                <CircleX aria-hidden className="size-4 text-danger" />
                <span className="text-danger">Niepoprawna odpowiedź</span>
              </>
            )}
          </p>
        </div>
      </fieldset>
    </form>
  );
};

/** Interactive quiz. Answers live in component state only, never stored. */
export const Quiz = ({ items }: { items: QuizItem[] }) => (
  <div className="flex flex-col gap-3">
    {items.map((item, at) => (
      <QuizQuestion key={at} item={item} number={at + 1} />
    ))}
  </div>
);
