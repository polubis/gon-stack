import {
  CircleCheck,
  CircleX,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  TimerOff,
  TriangleAlert,
} from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FormEvent,
  type SyntheticEvent,
} from 'react';
import { cn } from '@repo/react-kit/cn';
import {
  parseExam,
  type ExamConfig,
} from '@/shared/knowledge-blocks/exam-parse';
import type { QuizItem } from '@/shared/knowledge-blocks/quiz-parse';
import { Button } from '@/shared/ui/controls';
import {
  fetchExamAttempts,
  saveExamResult,
  type ExamAttempts,
  type ExamHost,
  type ExamSaved,
} from '../integration/exams';
import { examErrorText } from './exam-errors';
import { AnswerFields, isCorrect } from './quiz';

const TICK_MS = 250;

const clock = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const plural = (n: number, one: string, few: string, many: string): string =>
  n === 1
    ? one
    : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)
      ? few
      : many;

const attemptsText = (n: number) =>
  `${n} ${plural(n, 'powtórzenie', 'powtórzenia', 'powtórzeń')}`;

const CARD = 'flex min-w-0 flex-col gap-3 rounded-2xl border border-line p-3';

const ExamError = ({ code }: { code: string }) => (
  <div
    role="alert"
    data-exam-error={code}
    className="flex min-w-0 flex-col gap-1 rounded-2xl border border-danger-line bg-danger-faint p-3"
  >
    <p className="flex items-center gap-2 font-semibold text-danger">
      <TriangleAlert aria-hidden className="size-5 shrink-0" />
      Błędna definicja egzaminu
    </p>
    <p className="text-xs text-ink-soft">{code.toUpperCase()}</p>
    <p className="break-words text-sm">{examErrorText(code)}</p>
  </div>
);

const Facts = ({
  config,
  total,
  used,
}: {
  config: ExamConfig;
  total: number;
  used: number;
}) => (
  <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
    <li>Pytań: {total}</li>
    <li>
      {attemptsText(config.attempts)}
      {used > 0 ? ` (wykorzystano: ${used})` : ''}
    </li>
    <li>Czas całego egzaminu: {config.durationMin} min</li>
    <li>Czas na pytanie: {config.questionSec} s</li>
  </ul>
);

type RunQuestionProps = {
  item: QuizItem;
  number: number;
  total: number;
  last: boolean;
  msLeft: number;
  examMsLeft: number;
  onAnswer: (correct: boolean) => void;
};

const RunQuestion = ({
  item,
  number,
  total,
  last,
  msLeft,
  examMsLeft,
  onAnswer,
}: RunQuestionProps) => {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const empty = item.type === 'text' ? text.trim() === '' : picked.length === 0;
  const toggle = (at: number) =>
    setPicked((prev) =>
      item.type === 'single'
        ? [at]
        : prev.includes(at)
          ? prev.filter((p) => p !== at)
          : [...prev, at],
    );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!empty) onAnswer(isCorrect(item, item.type === 'text' ? text : picked));
  };
  return (
    <form onSubmit={submit} className="min-w-0">
      <fieldset className={CARD}>
        <legend className="max-w-full break-words px-1 font-semibold">
          {number}. {item.question}
        </legend>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
          <span>
            Pytanie {number} z {total}
          </span>
          <span role="timer" aria-label="Czas na pytanie">
            Pytanie: {clock(msLeft)}
          </span>
          <span role="timer" aria-label="Czas egzaminu">
            Egzamin: {clock(examMsLeft)}
          </span>
        </p>
        <AnswerFields
          item={item}
          number={number}
          text={text}
          picked={picked}
          onText={setText}
          onToggle={toggle}
        />
        <div>
          <Button
            type="submit"
            data-e2e="knowledge:exam-submit"
            disabled={empty}
            className="w-auto px-4 py-1.5 disabled:opacity-50"
          >
            {last ? 'Zakończ egzamin' : 'Zatwierdź i dalej'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
};

type Run = { start: number; questionStart: number; correct: number };
type Outcome = { score: number; durationMs: number; timedOut: boolean };
type Save =
  | { state: 'preview' }
  | { state: 'saving' }
  | { state: 'saved'; saved: ExamSaved }
  | { state: 'error' };

const savedText = (saved: ExamSaved) =>
  saved.savedTo === 'account'
    ? 'Wynik zapisany na Twoim koncie.'
    : 'Wynik zapisany anonimowo, pod identyfikatorem tej przeglądarki.';

/**
 * A quiz with limits: attempts, total time and time per question. First touch
 * shows the rules; the result of every attempt is saved (account when signed
 * in, else the device session). Without a host (a preview) nothing is saved.
 */
export const Exam = ({
  source,
  index,
  host,
}: {
  source: string;
  index: number;
  host?: ExamHost;
}) => {
  const parsed = parseExam(source);
  return parsed.ok ? (
    <ExamRun
      config={parsed.config}
      items={parsed.items}
      index={index}
      host={host}
    />
  ) : (
    <ExamError code={parsed.code} />
  );
};

const ExamRun = ({
  config,
  items,
  index,
  host,
}: {
  config: ExamConfig;
  items: QuizItem[];
  index: number;
  host?: ExamHost;
}) => {
  const [phase, setPhase] = useState<'idle' | 'notice' | 'running' | 'done'>(
    'idle',
  );
  const [at, setAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [attempts, setAttempts] = useState<ExamAttempts | null>(
    host ? null : { attemptsUsed: 0, maxAttempts: config.attempts, best: null },
  );
  const [loadFailed, setLoadFailed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [save, setSave] = useState<Save>({ state: 'preview' });
  const [run, setRun] = useState<Run>({
    start: 0,
    questionStart: 0,
    correct: 0,
  });
  /** Guards against a second finish from a tick that fires before the screen updates. */
  const ended = useRef(true);
  const startButton = useRef<HTMLButtonElement>(null);

  const [loadTry, setLoadTry] = useState(0);
  const reelId = host?.reelId;
  const slug = host?.slug;
  const password = host?.password;
  useEffect(() => {
    if (!reelId) return;
    let current = true;
    fetchExamAttempts({ reelId, slug, password }, index).then(
      (loaded) => current && setAttempts(loaded),
      () => current && setLoadFailed(true),
    );
    return () => {
      current = false;
    };
  }, [reelId, slug, password, index, loadTry]);

  useEffect(() => {
    if (phase === 'notice') startButton.current?.focus();
  }, [phase]);

  const persist = async (result: Outcome) => {
    if (!host) return setSave({ state: 'preview' });
    setSave({ state: 'saving' });
    try {
      const saved = await saveExamResult(host, index, {
        score: result.score,
        total: items.length,
        durationMs: result.durationMs,
        timedOut: result.timedOut,
      });
      setSave({ state: 'saved', saved });
      setAttempts((prev) => ({
        attemptsUsed: saved.attemptsUsed,
        maxAttempts: saved.maxAttempts,
        best:
          !prev?.best ||
          result.score / items.length > prev.best.score / prev.best.total
            ? { score: result.score, total: items.length }
            : prev.best,
      }));
    } catch {
      setSave({ state: 'error' });
    }
  };

  const finish = (timedOut: boolean, correct = run.correct) => {
    if (ended.current) return;
    ended.current = true;
    const result = {
      score: correct,
      durationMs: Math.min(Date.now() - run.start, config.durationMin * 60_000),
      timedOut,
    };
    setOutcome(result);
    setPhase('done');
    if (!host)
      setAttempts((prev) => ({
        attemptsUsed: (prev?.attemptsUsed ?? 0) + 1,
        maxAttempts: config.attempts,
        best: prev?.best ?? null,
      }));
    void persist(result);
  };

  const answer = (ok: boolean) => {
    const correct = run.correct + (ok ? 1 : 0);
    if (at + 1 >= items.length) return finish(false, correct);
    const t = Date.now();
    setRun({ ...run, correct, questionStart: t });
    setNow(t);
    setAt(at + 1);
  };

  const start = () => {
    const t = Date.now();
    ended.current = false;
    setRun({ start: t, questionStart: t, correct: 0 });
    setNow(t);
    setAt(0);
    setOutcome(null);
    setPhase('running');
  };

  const tick = useEffectEvent(() => {
    const t = Date.now();
    setNow(t);
    if (t - run.start >= config.durationMin * 60_000) finish(true);
    else if (t - run.questionStart >= config.questionSec * 1000) answer(false);
  });
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [phase]);

  const firstTouch = (event: SyntheticEvent) => {
    event.preventDefault();
    if (attempts) setPhase('notice');
  };

  if (loadFailed)
    return (
      <div role="alert" className={CARD}>
        <p className="flex items-center gap-2 font-semibold text-danger">
          <TriangleAlert aria-hidden className="size-5 shrink-0" />
          Nie udało się wczytać egzaminu
        </p>
        <p className="text-xs text-ink-soft">EXAM_ATTEMPTS_LOAD_FAILED</p>
        <p className="text-sm">Sprawdź połączenie i spróbuj jeszcze raz.</p>
        <div>
          <Button
            variant="ghost"
            className="w-auto px-4 py-1.5"
            onClick={() => {
              setLoadFailed(false);
              setLoadTry((n) => n + 1);
            }}
          >
            <RotateCcw aria-hidden className="size-4" />
            Spróbuj ponownie
          </Button>
        </div>
      </div>
    );

  if (!attempts)
    return (
      <div
        role="status"
        aria-label="Wczytywanie egzaminu"
        className={cn(CARD, 'animate-pulse motion-reduce:animate-none')}
      >
        <div className="h-5 w-2/3 rounded bg-track" />
        <div className="h-9 w-full rounded bg-track" />
      </div>
    );

  const used = attempts.attemptsUsed;
  const left = config.attempts - used;

  if (phase === 'idle' && left <= 0)
    return (
      <div data-exam="exhausted" className={CARD}>
        <p className="flex items-center gap-2 font-semibold">
          <GraduationCap aria-hidden className="size-5 shrink-0 text-brand" />
          Egzamin zakończony
        </p>
        <p role="status" className="text-sm">
          Wykorzystano wszystkie powtórzenia ({used}/{config.attempts}).
          {attempts.best
            ? ` Najlepszy wynik: ${attempts.best.score}/${attempts.best.total}.`
            : ''}
        </p>
      </div>
    );

  if (phase === 'notice')
    return (
      <div
        role="alertdialog"
        aria-labelledby={`exam-${index}-title`}
        aria-describedby={`exam-${index}-text`}
        data-e2e="knowledge:exam-notice"
        onKeyDown={(e) => e.key === 'Escape' && setPhase('idle')}
        className={cn(CARD, 'border-brand')}
      >
        <p
          id={`exam-${index}-title`}
          className="flex items-center gap-2 font-semibold"
        >
          <GraduationCap aria-hidden className="size-5 shrink-0 text-brand" />
          To jest egzamin
        </p>
        <div id={`exam-${index}-text`} className="flex flex-col gap-2">
          <Facts config={config} total={items.length} used={used} />
          <p className="text-sm">
            {host
              ? 'Wynik zostanie zapisany: na Twoim koncie, a bez logowania anonimowo pod identyfikatorem tej przeglądarki.'
              : 'To podgląd: wynik nie zostanie zapisany.'}{' '}
            Czas liczy się od chwili, gdy zaczniesz.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            ref={startButton}
            type="button"
            data-e2e="knowledge:exam-start"
            onClick={start}
            className="cta rounded-full px-4 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Zaczynam egzamin
          </button>
          <Button
            variant="ghost"
            data-e2e="knowledge:exam-cancel"
            className="w-auto px-4 py-1.5"
            onClick={() => setPhase('idle')}
          >
            Wróć
          </Button>
        </div>
      </div>
    );

  if (phase === 'running') {
    const examMsLeft = config.durationMin * 60_000 - (now - run.start);
    const msLeft = config.questionSec * 1000 - (now - run.questionStart);
    return (
      <RunQuestion
        key={at}
        item={items[at]!}
        number={at + 1}
        total={items.length}
        last={at + 1 >= items.length}
        msLeft={msLeft}
        examMsLeft={examMsLeft}
        onAnswer={answer}
      />
    );
  }

  if (phase === 'done' && outcome)
    return (
      <div data-exam="result" className={CARD}>
        <p className="flex items-center gap-2 font-semibold">
          {outcome.score === items.length ? (
            <CircleCheck aria-hidden className="size-5 shrink-0 text-brand" />
          ) : (
            <CircleX aria-hidden className="size-5 shrink-0 text-danger" />
          )}
          Wynik: {outcome.score}/{items.length}
        </p>
        <p role="status" className="flex flex-col gap-1 text-sm">
          <span>
            Czas: {clock(outcome.durationMs)}
            {outcome.timedOut ? ' (czas egzaminu minął)' : ''}.
          </span>
          <span>
            Powtórzenia: {used}/{config.attempts}.
          </span>
          {save.state === 'saving' ? (
            <span className="flex items-center gap-1">
              <LoaderCircle
                aria-hidden
                className="size-4 animate-spin motion-reduce:animate-none"
              />
              Zapisuję wynik…
            </span>
          ) : null}
          {save.state === 'saved' ? <span>{savedText(save.saved)}</span> : null}
          {save.state === 'preview' ? (
            <span>To podgląd: wynik nie jest zapisywany.</span>
          ) : null}
        </p>
        {save.state === 'error' ? (
          <div role="alert" className="flex flex-col gap-1 text-sm">
            <p className="flex items-center gap-2 font-semibold text-danger">
              <TimerOff aria-hidden className="size-4 shrink-0" />
              Nie zapisano wyniku
            </p>
            <p className="text-xs text-ink-soft">EXAM_SAVE_FAILED</p>
            <div>
              <Button
                variant="ghost"
                data-e2e="knowledge:exam-save-retry"
                className="w-auto px-4 py-1.5"
                onClick={() => void persist(outcome)}
              >
                <RotateCcw aria-hidden className="size-4" />
                Zapisz ponownie
              </Button>
            </div>
          </div>
        ) : null}
        {left > 0 && save.state !== 'saving' && save.state !== 'error' ? (
          <div>
            <Button
              data-e2e="knowledge:exam-retry"
              className="w-auto px-4 py-1.5"
              onClick={start}
            >
              <RotateCcw aria-hidden className="size-4" />
              Spróbuj ponownie (zostało: {left})
            </Button>
          </div>
        ) : null}
        {left <= 0 ? (
          <p className="text-sm">Wykorzystano wszystkie powtórzenia.</p>
        ) : null}
      </div>
    );

  const first = items[0]!;
  return (
    <div
      role="group"
      aria-label="Egzamin"
      data-exam="idle"
      onClickCapture={firstTouch}
      onFocusCapture={firstTouch}
      className="min-w-0"
    >
      <fieldset className={CARD}>
        <legend className="flex max-w-full items-center gap-2 break-words px-1 font-semibold">
          <GraduationCap aria-hidden className="size-5 shrink-0 text-brand" />
          Egzamin: {items.length}{' '}
          {plural(items.length, 'pytanie', 'pytania', 'pytań')}
        </legend>
        <p className="text-sm text-ink-soft">
          Dotknij pytania, aby poznać zasady i zacząć.
        </p>
        <p className="break-words font-semibold">1. {first.question}</p>
        <AnswerFields
          item={first}
          number={1}
          text=""
          picked={[]}
          onText={() => undefined}
          onToggle={() => undefined}
        />
      </fieldset>
    </div>
  );
};
