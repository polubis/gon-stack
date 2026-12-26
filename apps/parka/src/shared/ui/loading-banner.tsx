type Props = {
  active: boolean;
  label?: string;
};

/**
 * Indeterminate reload indicator (a bar sweeping until `active` ends) that keeps current data visible.
 * Overlays the top edge of
 * the nearest `relative` ancestor, so it takes no layout space and toggling it
 * never shifts the page.
 */
export const LoadingBanner = ({
  active,
  label = 'Ładowanie danych',
}: Props) => (
  <div
    role="status"
    aria-live="polite"
    className="pointer-events-none absolute inset-x-0 top-0 h-1 overflow-hidden"
  >
    {active ? (
      <>
        <span className="sr-only">{label}</span>
        <div className="h-full w-full bg-brand-soft">
          <div className="h-full w-2/5 animate-loading-bar rounded-full bg-linear-to-r from-transparent via-brand to-brand-dark motion-reduce:w-full motion-reduce:animate-none" />
        </div>
      </>
    ) : null}
  </div>
);
