import type z from 'zod';
import { examErrorMessage } from './exam-parse';
import { quizErrorMessage } from './quiz-parse';

/**
 * `superRefine` callback for a reel body: every `quiz` and `exam` block must be
 * valid. Mermaid is not checked here (the library is too big for the Worker),
 * the editor reports it.
 */
export const refineReelBlocks = (value: string, ctx: z.RefinementCtx): void => {
  for (const message of [quizErrorMessage(value), examErrorMessage(value)])
    if (message) ctx.addIssue({ code: 'custom', message });
};
