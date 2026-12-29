import { screen } from '@testing-library/react';

// Mobile and desktop markup render side by side in jsdom: compare the distinct
// places all links of one name lead to.
export const linkTargets = (name: string | RegExp) => [
  ...new Set(
    screen
      .getAllByRole('link', { name })
      .map((link) => link.getAttribute('href')),
  ),
];
