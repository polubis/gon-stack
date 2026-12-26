/**
 * Red asterisk of a required label. Empty `aria-hidden` element with a
 * pseudo-element: neither the label text nor the accessible name change.
 */
export const RequiredMark = () => (
  <span
    aria-hidden="true"
    className="ml-0.5 text-red-400 after:content-['*']"
  />
);
