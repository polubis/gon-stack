import type { ReactNode } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  History,
  Image,
  Inbox,
  MessageSquare,
  Paperclip,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  Beat,
  Frame,
  IconDot,
  Pill,
  Row,
  Screen,
  ScreenTitle,
  Stack,
  Tap,
} from './kit';

/* Czas scenes. Made-up data; each ends within ~4.5 s. */

const Task = ({
  title,
  done,
  className,
}: {
  title: string;
  done?: boolean;
  className?: string;
}) => (
  <div
    className={cn(
      'flex items-center gap-2 rounded-xl border border-line bg-card p-2 text-xs',
      className,
    )}
  >
    {done ? (
      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
    ) : (
      <Circle className="h-4 w-4 shrink-0 text-ink-soft" />
    )}
    <span
      className={cn('flex-1 truncate', done && 'text-ink-soft line-through')}
    >
      {title}
    </span>
  </div>
);

/** Shown only between `from` and `to` seconds; `to` omitted = the end state. */
const Phase = ({
  from,
  to,
  className,
  children,
}: {
  from?: number;
  to?: number;
  className?: string;
  children?: ReactNode;
}) => {
  const body =
    from === undefined ? (
      <div className={className}>{children}</div>
    ) : (
      <Beat kind="in" at={from} className={className}>
        {children}
      </Beat>
    );
  return to === undefined ? (
    body
  ) : (
    <Beat kind="out" at={to} className="absolute inset-0">
      {body}
    </Beat>
  );
};

const VIEWS = ['Dzień', 'Tydzień', 'Miesiąc'] as const;

const UNDERLINE = 'absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-brand';

/** Day, week, month: the switch moves, the plan regroups each time. */
export const PeriodsScene = () => (
  <Frame>
    <Screen>
      <div className="grid grid-cols-3 rounded-full bg-brand-soft p-0.5 text-caption font-semibold">
        {VIEWS.map((view, index) => (
          <span key={view} className="relative grid min-h-7 place-items-center">
            {view}
            {index === 0 ? <Phase to={1.4} className={UNDERLINE} /> : null}
            {index === 1 ? (
              <Phase from={1.4} to={2.9} className={UNDERLINE} />
            ) : null}
            {index === 2 ? <Phase from={2.9} className={UNDERLINE} /> : null}
          </span>
        ))}
      </div>
      <div className="relative h-32">
        <Phase to={1.4} className="space-y-1.5">
          <Task title="Plan tygodnia" done />
          <Task title="Rozmowa z klientem" />
          <Task title="Przegląd budżetu" />
        </Phase>
        <Phase from={1.5} to={2.9} className="grid grid-cols-7 gap-1">
          {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].map((day, index) => (
            <div key={day} className="space-y-1 text-center text-micro">
              <p className="text-ink-soft">{day}</p>
              {Array.from({ length: (index % 3) + 1 }, (_, n) => (
                <span key={n} className="block h-3 rounded bg-brand-soft" />
              ))}
            </div>
          ))}
        </Phase>
        <Beat
          kind="in"
          at={3}
          className="grid h-full grid-cols-7 gap-1 text-micro"
        >
          {Array.from({ length: 28 }, (_, day) => (
            <span
              key={day}
              className={cn(
                'grid place-items-center rounded',
                day % 4 === 1 ? 'bg-accent text-on-accent' : 'bg-brand-softer',
              )}
            >
              {day + 1}
            </span>
          ))}
        </Beat>
      </div>
    </Screen>
  </Frame>
);

/** Backlog: a task without a day gets one and joins Friday's plan. */
export const BacklogScene = () => (
  <Frame>
    <div className="grid w-full max-w-72 grid-cols-2 gap-2">
      <Screen className="p-2">
        <ScreenTitle aside={<Inbox className="h-3.5 w-3.5 text-brand" />}>
          Backlog
        </ScreenTitle>
        <div className="relative">
          <Beat kind="out" at={1.2}>
            <Task title="Opłacić OC" className="relative" />
          </Beat>
          <span className="absolute inset-0">
            <Tap at={0.5} />
          </span>
        </div>
        <Task title="Nowe hobby" />
        <Task title="Remont" />
      </Screen>
      <Screen className="p-2">
        <ScreenTitle
          aside={<CalendarDays className="h-3.5 w-3.5 text-brand" />}
        >
          Piątek
        </ScreenTitle>
        <Task title="Trening" done />
        <Beat kind="in" at={1.6} className="rounded-xl">
          <Beat kind="glow" at={2.1} className="rounded-xl">
            <Task title="Opłacić OC" />
          </Beat>
        </Beat>
      </Screen>
    </div>
  </Frame>
);

const STATUSES = [
  { name: 'Do zrobienia', at: 0 },
  { name: 'W trakcie', at: 1 },
  { name: 'Zrobione', at: 2.2 },
] as const;

/** Statuses: the task steps through the owner's workflow to done. */
export const StatusesScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle>Zadanie</ScreenTitle>
      <Stack>
        <Beat kind="out" at={2.2}>
          <Task title="Przygotować prezentację" />
        </Beat>
        <Beat kind="in" at={2.2}>
          <Task title="Przygotować prezentację" done />
        </Beat>
      </Stack>
      <ol className="flex items-center gap-1.5">
        {STATUSES.map(({ name, at }) => (
          <li
            key={name}
            className="flex flex-1 items-center justify-center gap-1 rounded-full border border-line-strong py-1 text-micro font-semibold"
          >
            <Beat kind="pop" at={at} as="span">
              <CheckCircle2 className="h-3 w-3 text-brand" />
            </Beat>
            {name}
          </li>
        ))}
      </ol>
      <Pill tone="ghost" className="w-full">
        Następny status
        <Tap at={0.7} />
      </Pill>
      <Beat
        kind="pop"
        at={2.6}
        className="rounded-lg bg-accent-soft px-2 py-1 text-center text-caption font-semibold text-ink"
      >
        Gotowe! Zadanie trafia do zrobionych
      </Beat>
    </Screen>
  </Frame>
);

/** Comments and attachments: a note is written, a photo gets attached. */
export const CommentsScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle
        aside={
          <span className="flex items-center gap-2 text-caption text-ink-soft">
            <MessageSquare className="h-3 w-3" />2
            <Paperclip className="h-3 w-3" />1
          </span>
        }
      >
        Remont łazienki
      </ScreenTitle>
      <Beat
        kind="in"
        at={0.2}
        className="rounded-xl rounded-tl-sm bg-brand-softer p-2 text-xs"
      >
        Kafelki zamówione, dostawa w środę.
      </Beat>
      <div className="rounded-xl rounded-tl-sm bg-brand-softer p-2 text-xs">
        <Beat kind="type" at={0.9} as="span">
          Zdjęcie wymiarów poniżej.
        </Beat>
      </div>
      <Beat kind="pop" at={2}>
        <Row
          icon={
            <IconDot>
              <Image className="h-3.5 w-3.5" />
            </IconDot>
          }
          name="wymiary.jpg"
          value="1,2 MB"
        />
      </Beat>
    </Screen>
  </Frame>
);

/** History: every change of the task lands on its timeline. */
export const HistoryScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle aside={<History className="h-3.5 w-3.5 text-brand" />}>
        Historia zmian
      </ScreenTitle>
      <ol className="space-y-2 border-l-2 border-line pl-3">
        {[
          { what: 'Utworzono zadanie', when: 'pon 9:12' },
          { what: 'Termin: pt → pon', when: 'wt 14:05' },
          { what: 'Status: Zrobione', when: 'śr 18:40' },
        ].map(({ what, when }, index) => (
          <Beat
            key={what}
            kind="in"
            at={0.4 + index * 0.7}
            as="li"
            className="relative text-xs"
          >
            <span className="absolute top-1 -left-4 size-2 rounded-full bg-brand" />
            <p className="font-semibold">{what}</p>
            <p className="text-micro text-ink-soft">{when}</p>
          </Beat>
        ))}
      </ol>
    </Screen>
  </Frame>
);
