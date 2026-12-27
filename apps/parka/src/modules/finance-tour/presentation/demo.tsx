import { Main as Walkthrough } from '@/shared/walkthrough/presentation/main';
import type { WalkthroughOutcome } from '@/shared/walkthrough/domain/models';
import { STEPS } from './steps';

/**
 * The animated demo itself. Loaded only when the tour opens (`lazy` in
 * `main.tsx`): its scenes never weigh on the app start.
 */
export const Demo = ({
  onFinish,
}: {
  onFinish: (outcome: WalkthroughOutcome, exitHref?: string) => void;
}) => <Walkthrough steps={STEPS} onFinish={onFinish} autoFocusPrimary />;
