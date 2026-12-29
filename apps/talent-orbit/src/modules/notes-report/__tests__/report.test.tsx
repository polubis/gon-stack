import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ReportMain } from '../presentation/report-main';

describe('Interview report page', () => {
  it('announces the report is ready', () => {
    render(<ReportMain />);

    expect(screen.getByRole('status')).toHaveTextContent('Report ready');
  });

  it('keeps the candidate anonymous', () => {
    render(<ReportMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      'Candidate (anonymous)CAND-7421',
    );
  });

  it('lists strengths and areas to explore', () => {
    render(<ReportMain />);
    const [strengths, areas] = screen.getAllByRole('list');

    expect(
      within(strengths).getByText('Effective problem solving approach'),
    ).toBeInTheDocument();
    expect(
      within(areas).getByText('Accessibility best practices'),
    ).toBeInTheDocument();
  });

  it('offers exporting and reading the candidate feedback', () => {
    render(<ReportMain />);

    expect(
      screen.getByRole('button', { name: 'Export to Word' }),
    ).toBeEnabled();
    expect(linkTargets('View details')).toEqual(['/notes-report-feedback/']);
    expect(linkTargets('Back to exam')).toEqual(['/notes-report-review/']);
  });

  it('marks reports as the current area in the menu', () => {
    render(<ReportMain />);
    const menu = screen.getByRole('navigation', { name: 'Talent Orbit' });

    expect(
      within(menu).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('Reports');
  });
});
