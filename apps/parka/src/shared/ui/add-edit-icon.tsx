import type { ComponentProps } from 'react';

/** Lucide-style pencil with a small plus: "add / edit". Decorative; name the button. */
export const AddEditIcon = (props: ComponentProps<'svg'>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    data-icon="add-edit"
    {...props}
  >
    <path d="M17.2 8.8a1 1 0 0 0-2.8-2.8L3.8 16.6a2 2 0 0 0-.5.8l-1.3 3.7a.5.5 0 0 0 .6.6l3.7-1.3a2 2 0 0 0 .8-.5z" />
    <path d="m13.5 7 2.8 2.8" />
    <path d="M18 14v6" />
    <path d="M15 17h6" />
  </svg>
);
