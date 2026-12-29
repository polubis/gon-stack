import type z from 'zod';
import { examErrorMessage } from './exam-parse';
import { mermaidErrorMessage } from './mermaid-parse';
import { quizErrorMessage } from './quiz-parse';

/**
 * `superRefine` callback for a reel body: every `quiz`, `exam` and `mermaid`
 * block must be valid. Async, so the schema needs `parseAsync`.
 */
export const refineReelBlocks = async (
  value: string,
  ctx: z.RefinementCtx,
): Promise<void> => {
  for (const message of [
    quizErrorMessage(value),
    examErrorMessage(value),
    await mermaidErrorMessage(value),
  ])
    if (message) ctx.addIssue({ code: 'custom', message });
};
