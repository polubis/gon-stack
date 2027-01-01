import { BookOpen, Check, Folder, Link2, Sparkles } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { Ring } from '@/shared/ui/ring';
import {
  Beat,
  Field,
  Frame,
  IconDot,
  Pill,
  Row,
  Screen,
  ScreenTitle,
  Tap,
} from './kit';

/* Wiedza scenes. Made-up data; each ends within ~4 s. */

/** Catalogs: pick a catalog, its topics and lessons unfold. */
export const CatalogsScene = () => (
  <Frame>
    <Screen>
      <div className="flex gap-1.5">
        <Pill className="relative">
          <Folder className="h-3 w-3" /> Programowanie
          <Tap at={0.3} />
        </Pill>
        <Pill tone="ghost">Języki</Pill>
      </div>
      {[
        { name: 'TypeScript od podstaw', value: '4 lekcje' },
        { name: 'Testy w praktyce', value: '3 lekcje' },
      ].map(({ name, value }, index) => (
        <Beat key={name} kind="in" at={0.8 + index * 0.4}>
          <Row
            icon={
              <IconDot>
                <BookOpen className="h-3.5 w-3.5" />
              </IconDot>
            }
            name={name}
            value={value}
          />
        </Beat>
      ))}
      <Beat kind="in" at={1.8} className="space-y-1 pl-9 text-xs">
        <p className="flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-brand" /> Typy i interfejsy
        </p>
        <p className="flex items-center gap-1.5">
          <Beat kind="pop" at={2.4} as="span">
            <Sparkles className="h-3.5 w-3.5 text-brand" />
          </Beat>
          Generyki
          <span className="rounded-full bg-accent px-1.5 text-micro font-semibold text-on-accent">
            Nowa
          </span>
        </p>
      </Beat>
    </Screen>
  </Frame>
);

const REELS = [
  {
    title: 'Czym jest closure?',
    body: 'Funkcja pamięta zmienne z miejsca, w którym powstała.',
  },
  {
    title: 'Event loop',
    body: 'Najpierw kod synchroniczny, potem mikrozadania, na końcu timery.',
  },
  {
    title: 'Promise.all',
    body: 'Czeka na wszystkie obietnice albo pierwszy błąd.',
  },
] as const;

/** Reels: short cards, swiped away one after another. */
export const ReelsScene = () => (
  <Frame>
    <div className="relative h-44 w-full max-w-60">
      {REELS.map(({ title, body }, index) => {
        const card = (
          <div
            className={cn(
              'flex h-44 flex-col justify-end rounded-3xl p-4 shadow-popover',
              index === REELS.length - 1
                ? 'bg-hero text-on-hero'
                : 'border border-line bg-card',
            )}
          >
            <p className="text-sm font-bold">{title}</p>
            <p className="mt-1 text-xs opacity-80">{body}</p>
          </div>
        );
        // Last one stays: the end state. The ones above swipe off in turn.
        return index === REELS.length - 1 ? (
          <div key={title} className="absolute inset-0">
            {card}
          </div>
        ) : (
          <Beat
            key={title}
            kind="swipe"
            at={1 + index * 1.2}
            className="absolute inset-0"
          >
            {card}
          </Beat>
        );
      }).reverse()}
    </div>
  </Frame>
);

const ANSWERS = [
  { text: 'let', right: false },
  { text: 'const', right: true },
  { text: 'var', right: false },
] as const;

/** Quiz: pick an answer, it turns right, the score updates. */
export const QuizScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle aside={<Pill tone="ghost">Pytanie 3 z 3</Pill>}>
        Quiz
      </ScreenTitle>
      <p className="text-xs font-semibold">Którego słowa użyjesz dla stałej?</p>
      {ANSWERS.map(({ text, right }) => (
        <div key={text} className="relative rounded-xl">
          {right ? (
            <Beat kind="glow" at={1.2} className="rounded-xl">
              <div className="flex items-center gap-2 rounded-xl border-2 border-brand bg-accent-soft p-2 font-mono text-xs text-ink">
                <span className="flex-1">{text}</span>
                <Beat kind="pop" at={1.2} as="span">
                  <Check className="h-4 w-4" />
                </Beat>
              </div>
              <Tap at={0.8} />
            </Beat>
          ) : (
            <div className="rounded-xl border border-line p-2 font-mono text-xs">
              {text}
            </div>
          )}
        </div>
      ))}
      <Beat
        kind="pop"
        at={2}
        className="rounded-lg bg-brand py-1 text-center text-caption font-semibold text-on-brand"
      >
        Wynik: 3 / 3
      </Beat>
    </Screen>
  </Frame>
);

/** Progress: the ring draws itself, stats count in. */
export const ProgressScene = () => (
  <Frame>
    <Screen className="flex items-center gap-3 space-y-0">
      <Ring pct={72} label="Postęp 72%" className="size-20">
        <span className="text-sm font-bold">72%</span>
      </Ring>
      <div className="min-w-0 flex-1 space-y-1.5 text-xs">
        {[
          { label: 'Ukończone lekcje', value: '18 / 25' },
          { label: 'Do powtórki', value: '4 lekcje' },
          { label: 'Seria', value: '6 dni' },
        ].map(({ label, value }, index) => (
          <Beat
            key={label}
            kind="in"
            at={0.6 + index * 0.35}
            className="flex justify-between gap-2"
          >
            <span className="text-ink-soft">{label}</span>
            <span className="font-semibold tabular-nums">{value}</span>
          </Beat>
        ))}
      </div>
    </Screen>
  </Frame>
);

/** Share: create a link to picked topics, it gets copied. */
export const ShareScene = () => (
  <Frame>
    <Screen>
      <ScreenTitle>Udostępnij</ScreenTitle>
      {['TypeScript od podstaw', 'Testy w praktyce'].map((name) => (
        <p key={name} className="flex items-center gap-2 text-xs">
          <span className="grid size-4 place-items-center rounded bg-brand text-on-brand">
            <Check className="h-3 w-3" />
          </span>
          {name}
        </p>
      ))}
      <Pill className="w-full">
        <Link2 className="h-3 w-3" /> Utwórz link
        <Tap at={0.6} />
      </Pill>
      <Beat kind="in" at={1.1}>
        <Field label="Link" typeAt={1.2}>
          parka.com/share/k7m2
        </Field>
      </Beat>
      <Beat
        kind="pop"
        at={2.4}
        className="flex items-center justify-center gap-1 rounded-lg bg-accent-soft py-1 text-caption font-semibold text-ink"
      >
        <Check className="h-3.5 w-3.5" /> Skopiowano link
      </Beat>
    </Screen>
  </Frame>
);
