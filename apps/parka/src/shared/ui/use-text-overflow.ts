import { useEffect, useState } from 'react';

/**
 * How many pixels a one-line text sticks out of its box; 0 when it fits.
 * Measured again whenever either one changes size: resize, a loaded font or
 * another text. Callback refs: a popover trigger may remount its content.
 */
export const useTextOverflow = () => {
  const [box, boxRef] = useState<HTMLSpanElement | null>(null);
  const [text, textRef] = useState<HTMLSpanElement | null>(null);
  const [overflow, setOverflow] = useState(0);

  useEffect(() => {
    if (!box || !text || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const extra = text.offsetWidth - box.clientWidth;
      // Both widths are rounded: a single pixel is not an overflow.
      setOverflow(extra > 1 ? extra : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(text);
    return () => observer.disconnect();
  }, [box, text]);

  return { boxRef, textRef, overflow };
};
