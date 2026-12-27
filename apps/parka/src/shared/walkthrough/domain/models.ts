import type { Brand } from '@repo/type-beast/brand';
import type { ComponentType } from 'react';

export type WalkthroughStepId = Brand<number, 'WalkthroughStepId'>;

export type WalkthroughStep = {
  id: WalkthroughStepId;
  /** Picture or animated scene of the step; decorative for screen readers. */
  illustration: ComponentType;
  title: string;
  /** Carries the whole meaning: the illustration is hidden from readers. */
  body: string;
  cta: string;
  /** Chapter (module) of the step; steps of one group sit next to each other. */
  group?: string;
  /** Where "Spróbuj" leads: ends the walkthrough, then the caller goes there. */
  tryHref?: string;
};

export type WalkthroughOutcome = 'completed' | 'skipped';
