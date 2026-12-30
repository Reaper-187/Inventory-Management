import {
  addMonths,
  addWeeks,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns';
import { DashboardPeriod } from '../dots/query-dashboard-period.dto.js';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface PeriodRanges {
  current: DateRange;
  previous: DateRange;
}

export function getPeriodRanges(
  period: DashboardPeriod,
  now: Date = new Date(),
): PeriodRanges {
  if (period === DashboardPeriod.WEEK) {
    const start = startOfWeek(now, { weekStartsOn: 1 });
    return {
      current: { start, end: addWeeks(start, 1) },
      previous: { start: subWeeks(start, 1), end: start },
    };
  }

  const start = startOfMonth(now);

  return {
    current: { start, end: addMonths(start, 1) },
    previous: { start: subMonths(start, 1), end: start },
  };
}
