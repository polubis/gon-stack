import { useState, type CSSProperties } from 'react';
import * as Popover from '@radix-ui/react-popover';
import {
  Heart,
  Laugh,
  Lightbulb,
  ThumbsDown,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import { Button } from '@/shared/ui/controls';
import { usePopoverOpen } from '@/shared/ui/use-popover-open';
import type { RatingCategory } from '../domain/rating';
import {
  playRateSound,
  playRateSubmit,
  primeAudio,
} from '../integration/rating-sounds';

type Reaction = {
  category: RatingCategory;
  label: string;
  icon: LucideIcon;
  text: string;
  /** Fill of the picked icon. */
  fill: string;
  line: string;
  /** Lines of the burst: the better the rating, the more. */
  burst: number;
};

const REACTIONS: readonly Reaction[] = [
  {
    category: 'perfect',
    label: 'Świetna',
    icon: Heart,
    text: 'text-rate-perfect',
    fill: 'fill-current',
    line: 'bg-rate-perfect',
    burst: 5,
  },
  {
    category: 'good',
    label: 'Dobra',
    icon: Lightbulb,
    text: 'text-rate-good',
    fill: 'fill-current',
    line: 'bg-rate-good',
    burst: 4,
  },
  {
    category: 'decent',
    label: 'Niezła',
    icon: ThumbsUp,
    text: 'text-rate-decent',
    fill: 'fill-current',
    line: 'bg-rate-decent',
    burst: 3,
  },
  {
    category: 'bad',
    label: 'Słaba',
    icon: ThumbsDown,
    text: 'text-rate-bad',
    fill: 'fill-current',
    line: 'bg-rate-bad',
    burst: 2,
  },
  {
    category: 'ugly',
    label: 'Kiepska',
    icon: Laugh,
    text: 'text-rate-ugly',
    // A solid fill would swallow the face.
    fill: 'fill-current/25',
    line: 'bg-rate-ugly',
    burst: 1,
  },
];

const BURST_SPAN = 140;

/** Short lines shooting up from the button right after a rating. */
const Burst = ({ reaction }: { reaction: Reaction }) => (
  <span
    aria-hidden="true"
    data-e2e="share-preview:rate-burst"
    className="pointer-events-none absolute left-1/2 top-1/2 size-0"
  >
    {Array.from({ length: reaction.burst }, (_, i) => {
      const angle =
        reaction.burst === 1
          ? -90
          : -90 - BURST_SPAN / 2 + (i * BURST_SPAN) / (reaction.burst - 1);
      return (
        <span
          key={i}
          className="absolute left-0 top-0 origin-top-left"
          style={{ rotate: `${angle}deg` } satisfies CSSProperties}
        >
          <span
            className={cn(
              'ml-5 block h-0.5 w-3 origin-left rounded-full opacity-0 motion-safe:animate-rate-burst',
              reaction.line,
            )}
            style={{ animationDelay: `${i * 40}ms` }}
          />
        </span>
      );
    })}
  </span>
);

/**
 * The one rating button of a reel: opens the five reactions, picking one plays
 * its note, sending plays the run up the scale and the button jumps.
 */
export const RateButton = ({
  reelId,
  rating,
  onRate,
}: {
  reelId: string;
  rating: RatingCategory | undefined;
  onRate: (category: RatingCategory) => void;
}) => {
  const { open, setOpen } = usePopoverOpen('rate');
  const [picked, setPicked] = useState<RatingCategory | null>(null);
  // Only a rating sent here bursts, not one read or met by swiping.
  const [burst, setBurst] = useState({ reelId: '', key: 0 });

  const current = REACTIONS.find((r) => r.category === rating);
  const Icon = current?.icon ?? Heart;
  const selected = picked ?? rating ?? null;

  const onOpenChange = (next: boolean) => {
    if (next) primeAudio();
    setPicked(null);
    setOpen(next);
  };

  const pick = (category: RatingCategory) => {
    playRateSound(category);
    setPicked(category);
  };

  const submit = () => {
    if (!selected) return;
    playRateSubmit(selected);
    if (selected !== rating) {
      onRate(selected);
      setBurst({ reelId, key: burst.key + 1 });
    }
    onOpenChange(false);
  };

  return (
    <div className="relative">
      <Popover.Root modal open={open} onOpenChange={onOpenChange}>
        <Popover.Trigger
          data-e2e="share-preview:rate"
          aria-label={
            current
              ? `Twoja ocena: ${current.label}. Zmień ocenę rolki`
              : 'Oceń rolkę'
          }
          title={current ? 'Zmień ocenę rolki' : 'Oceń rolkę'}
          className="pressable grid size-11 shrink-0 place-items-center rounded-full hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon
            key={current ? `${reelId}:${current.category}` : 'idle'}
            aria-hidden="true"
            className={cn(
              'size-5',
              current
                ? cn(
                    current.text,
                    current.fill,
                    'motion-safe:animate-rate-jump',
                  )
                : 'text-ink-soft motion-safe:animate-rate-attract-jump',
            )}
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            data-e2e="share-preview:rate-panel"
            aria-label="Ocena rolki"
            align="end"
            sideOffset={8}
            collisionPadding={8}
            // Arrows here must not turn the reel behind.
            onKeyDown={(e) => {
              if (e.key.startsWith('Arrow')) e.stopPropagation();
            }}
            className="z-(--z-popover) w-76 max-w-(--radix-popover-content-available-width) rounded-2xl border border-line-strong bg-card p-4 text-ink shadow-popover focus:outline-none motion-safe:data-[state=open]:animate-rate-panel-in motion-safe:data-[state=closed]:animate-rate-panel-out"
          >
            <h3 className="text-sm font-semibold">
              {rating ? 'Zmień swoją ocenę' : 'Jak oceniasz tę rolkę?'}
            </h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              {rating
                ? 'Ta sama rolka, nowe wrażenie — wybierz, co pasuje teraz.'
                : 'Twoja ocena pomaga autorowi.'}
            </p>
            <div className="my-2.5 flex justify-between gap-1">
              {REACTIONS.map(({ category, label, icon: Face, text, fill }) => {
                const on = selected === category;
                return (
                  <button
                    key={category}
                    type="button"
                    data-e2e={`share-preview:rate-option:${category}`}
                    aria-label={`Ocena: ${label}`}
                    aria-pressed={on}
                    onClick={() => pick(category)}
                    className="group flex min-w-11 flex-col items-center gap-2 rounded-xl py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span
                      className={cn(
                        'pressable grid size-11 place-items-center rounded-full border bg-card',
                        on
                          ? 'border-line-strong shadow-popover'
                          : 'border-line shadow-card group-hover:border-line-strong',
                      )}
                    >
                      <Face
                        aria-hidden="true"
                        className={cn(
                          'size-5.5 transition-colors',
                          on ? cn(text, fill) : 'text-ink-soft',
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium leading-none',
                        on ? 'text-ink' : 'text-ink-soft',
                      )}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
            <Button
              data-e2e="share-preview:rate-submit"
              disabled={!selected}
              onClick={submit}
            >
              Wyślij ocenę
            </Button>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {current && burst.reelId === reelId ? (
        <Burst key={burst.key} reaction={current} />
      ) : null}
    </div>
  );
};
