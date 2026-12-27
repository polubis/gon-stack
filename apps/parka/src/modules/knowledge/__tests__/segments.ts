/**
 * The top bar is hidden from screen readers and says it all by its look:
 * colour = read, height = current, outline = current but unread.
 */
export const segments = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('header ol > li')].map((bar) => {
    const read = bar.classList.contains('bg-brand') ? 'read' : 'unread';
    if (!bar.classList.contains('h-2.5')) return read;
    const outline = bar.classList.contains('border-brand') ? ', outlined' : '';
    return `current ${read}${outline}`;
  });
