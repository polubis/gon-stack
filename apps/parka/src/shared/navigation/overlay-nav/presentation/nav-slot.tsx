import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@repo/react-kit/cn';
import { registerNav, useStage } from './nav-sequence';

type Props = {
  placement: 'side' | 'bottom';
  children: ReactNode;
};

/**
 * Holds the app nav. The bottom nav (mobile only) fades and slides away while
 * an overlay is open, as the first step of the overlay sequence (see
 * nav-sequence); hidden it is inert (no focus, no reading). Only opacity and
 * translate animate (compositor), on the frosted `nav` itself so its blur
 * fades and slides with it (an opacity on an ancestor would cut the blur at
 * once). While hidden the nav also drops its frosted background, blur and
 * shadow, so only the add button is left. The wrapper only flips `visibility` after the slide, which drops the
 * blur layer for good; its space stays. Its height is published as
 * `--bottom-nav-h` for the add button.
 * Motion is off under `motion-reduce`. The side nav (desktop) is never touched.
 */
export const NavSlot = ({ placement, children }: Props) => {
  const stage = useStage();
  const ref = useRef<HTMLDivElement>(null);
  const hidden = stage !== 'rest';

  useEffect(() => {
    const node = ref.current;
    if (placement !== 'bottom' || !node) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      root.setProperty('--bottom-nav-h', `${node.offsetHeight}px`),
    );
    observer.observe(node);
    const unregister = registerNav(node);
    return () => {
      observer.disconnect();
      unregister();
    };
  }, [placement]);

  if (placement === 'side')
    return (
      <div className="z-(--z-raised) hidden h-full w-64 shrink-0 lg:block xl:w-72">
        {children}
      </div>
    );

  return (
    <div
      ref={ref}
      inert={hidden}
      aria-hidden={hidden || undefined}
      data-overlay-hidden={hidden}
      className={cn(
        'z-(--z-raised) flow-root shrink-0 ease-out [transition-duration:120ms] [transition-property:visibility] motion-reduce:transition-none lg:hidden [&_nav]:ease-out [&_nav]:[transition-duration:120ms] [&_nav]:[transition-property:opacity,translate,background-color,backdrop-filter,box-shadow] motion-reduce:[&_nav]:transition-none',
        hidden &&
          'invisible [&_nav]:translate-y-full [&_nav]:bg-transparent [&_nav]:opacity-0 [&_nav]:will-change-[translate,opacity] [&_nav]:[-webkit-backdrop-filter:none] [&_nav]:[backdrop-filter:none] [&_nav]:[box-shadow:none]',
      )}
    >
      {children}
    </div>
  );
};

/**
 * A page with a floating add button (see `FabRail`, below `md`) ends its scroll
 * area above the button, so the button never lies on content: 4.5rem is the
 * button plus its gap to the nav. With the nav away the area still reaches the
 * screen bottom and pads by the same amount, so content does not move.
 */
const ABOVE_FAB = 'max-md:has-[~#fab-layer>*]:mb-18';
const UNDER_FAB =
  'max-md:has-[~#fab-layer>*]:pb-[calc(var(--bottom-nav-h,0px)+4.5rem)]';

/**
 * Scroll area above the bottom nav (mobile). Its bottom edge fades into the
 * nav; while the nav is away the fade is off and the area grows over the empty
 * nav space (negative margin, equal padding: content does not move), so the
 * page runs to the screen bottom instead of ending in a hard edge over the
 * bare ambient gradient. Both settle with the nav slide, none under
 * `motion-reduce`.
 */
export const NavScroll = ({ children }: { children: ReactNode }) => {
  const rest = useStage() === 'rest';
  return (
    <div
      className={cn(
        'flex min-h-0 w-full flex-1 flex-col overflow-y-auto ease-out max-lg:[transition-duration:120ms] max-lg:[transition-property:margin,padding] motion-reduce:transition-none',
        rest
          ? cn('max-lg:mask-b-from-[calc(100%-1.25rem)]', ABOVE_FAB)
          : cn(
              'max-lg:mb-[calc(-1*var(--bottom-nav-h,0px))] max-lg:pb-(--bottom-nav-h)',
              UNDER_FAB,
            ),
      )}
    >
      {children}
    </div>
  );
};
