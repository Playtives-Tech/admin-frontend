import type { Opportunity } from '@/lib/services/opportunity-service';

type DealSchedule = Pick<
  Opportunity,
  | 'assetLifecycleEnabled'
  | 'commencementDate'
  | 'distributionStartAt'
  | 'durationMonths'
  | 'durationUnit'
  | 'durationValue'
  | 'isConcluded'
  | 'status'
  | 'termType'
>;

export type ClosingSoonDetails = Readonly<{ endsAt: Date }>;

const lagosDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Lagos',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The final calendar month of the scheduled deal, not the member offer window. */
export function getClosingSoonDetails(
  opportunity: DealSchedule,
  now: Date = new Date(),
): ClosingSoonDetails | null {
  if (
    opportunity.isConcluded ||
    ['DRAFT', 'COMPLETED', 'CANCELLED', 'DELETING'].includes(opportunity.status) ||
    (opportunity.termType ?? 'FIXED_TERM') !== 'FIXED_TERM'
  ) {
    return null;
  }

  const startValue = opportunity.assetLifecycleEnabled
    ? opportunity.distributionStartAt
    : opportunity.commencementDate;
  if (!startValue) return null;
  const startsAt = new Date(startValue);
  const duration = opportunity.durationValue ?? opportunity.durationMonths;
  const unit = opportunity.durationUnit ?? 'MONTHS';
  if (
    !Number.isFinite(startsAt.getTime()) ||
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration <= 0 ||
    !['DAYS', 'MONTHS', 'YEARS'].includes(unit)
  ) {
    return null;
  }

  const endsAt = addDuration(startsAt, duration, unit);
  endsAt.setUTCHours(13, 25, 0, 0); // Match the ownership maturity schedule.
  const finalMonthStartsAt = addMonthsClamped(endsAt, -1);
  if (
    !Number.isFinite(now.getTime()) ||
    now.getTime() < startsAt.getTime() ||
    now.getTime() >= endsAt.getTime() ||
    lagosCalendarDay(now) < lagosCalendarDay(finalMonthStartsAt)
  ) {
    return null;
  }

  return { endsAt };
}

function addDuration(start: Date, amount: number, unit: 'DAYS' | 'MONTHS' | 'YEARS'): Date {
  if (unit === 'DAYS') {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + amount);
    return date;
  }
  return addMonthsClamped(start, unit === 'YEARS' ? amount * 12 : amount);
}

function addMonthsClamped(start: Date, months: number): Date {
  const date = new Date(start);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}

function lagosCalendarDay(value: Date): number {
  const parts = lagosDateFormatter.formatToParts(value);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  return year * 10_000 + month * 100 + day;
}
