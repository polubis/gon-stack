import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TimeKind } from '../domain/models';
import { ScreenSkeleton } from '../presentation/skeleton';

/** Rows of every task list placeholder. */
const TASK_ROWS = 10;
const WEEKDAYS = 7;
const MONTHS = 12;
/** List rows of the statistics placeholders, the same under every view. */
const INSIGHT_ROWS = 3;

const placeholders = () => screen.queryAllByRole('listitem', { hidden: true });

describe('time loading skeleton', () => {
  it.each<TimeKind>(['day', 'week', 'month', 'year'])(
    'stays hidden from assistive tech in the %s view',
    (kind) => {
      render(<ScreenSkeleton kind={kind} anchor="2026-11-17" />);

      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    },
  );

  it('day holds one list of task rows', () => {
    render(<ScreenSkeleton kind="day" anchor="2026-11-17" />);

    expect(placeholders()).toHaveLength(TASK_ROWS + INSIGHT_ROWS);
  });

  it('week holds a list of task rows for each weekday', () => {
    render(<ScreenSkeleton kind="week" anchor="2026-11-17" />);

    expect(placeholders()).toHaveLength(
      WEEKDAYS + WEEKDAYS * TASK_ROWS + INSIGHT_ROWS,
    );
  });

  it.each([
    ['2026-11-17', 42],
    ['2027-02-10', 28],
    ['2026-10-05', 35],
  ])('month of %s holds as many cells as the calendar', (anchor, cells) => {
    render(<ScreenSkeleton kind="month" anchor={anchor} />);

    expect(placeholders()).toHaveLength(WEEKDAYS + cells + INSIGHT_ROWS);
  });

  it('year holds one card per month', () => {
    render(<ScreenSkeleton kind="year" anchor="2026-11-17" />);

    expect(placeholders()).toHaveLength(MONTHS + INSIGHT_ROWS);
  });
});
