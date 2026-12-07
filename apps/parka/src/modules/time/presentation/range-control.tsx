import type { ComponentProps } from 'react';
import { PeriodControl } from '@/shared/period-control/presentation/period-control';
import { PeriodRangeDialog } from '@/shared/period-control/presentation/period-range-dialog';
import { addDays } from '@/shared/period/period';
import { useContext } from './context';

/** How far past today an own range may reach (tasks live in the future too). */
const RANGE_AHEAD_DAYS = 366;

/** Period control of the time views: the future is open, own ranges reach a year ahead. */
export const RangeControl = (
  props: Pick<
    ComponentProps<typeof PeriodControl>,
    'period' | 'onChange' | 'hostsRange'
  >,
) => (
  <PeriodControl
    {...props}
    today={useContext().now.day}
    allowFuture
    renderRange={(range) => (
      <PeriodRangeDialog
        {...range}
        last={addDays(range.today, RANGE_AHEAD_DAYS)}
      />
    )}
  />
);
