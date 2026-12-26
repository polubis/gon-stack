import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConfigureMain } from '../presentation/configure-main';

describe('Exam configure page', () => {
  it('marks the deadline and closing dates as required', () => {
    render(<ConfigureMain />);

    for (const label of ['Deadline', 'Closes']) {
      expect(screen.getByLabelText(label)).toBeRequired();
      expect(
        screen.getByText(label).querySelector('[aria-hidden="true"]'),
      ).toBeInTheDocument();
    }
    expect(screen.getByLabelText('Exam name')).not.toBeRequired();
  });
});
