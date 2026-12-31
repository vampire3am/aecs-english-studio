import { sql, type SQL } from 'drizzle-orm';

export const DEFAULT_TIME_ZONE = 'Asia/Kathmandu';

export function safeTimeZone(tz?: string | null): string {
  const candidate = (tz || DEFAULT_TIME_ZONE).trim();
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/**
 * Returns the YYYY-MM-DD calendar date in the given IANA time zone.
 * Keeps timestamps stored as UTC while comparing student-local days.
 */
export function dayInTimeZone(tz: string | null | undefined = DEFAULT_TIME_ZONE, date = new Date()): string {
  const zone = safeTimeZone(tz);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function shiftDay(day: string, n: number): string {
  return new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
}

/**
 * Postgres expression converting a UTC `timestamp without time zone` column to a student's local date.
 */
export function utcTimestampDaySql(col: SQL, tz: string = DEFAULT_TIME_ZONE): SQL {
  const zone = safeTimeZone(tz);
  return sql`(${col} AT TIME ZONE 'UTC' AT TIME ZONE ${zone})::date`;
}

export function currentDaySql(tz: string = DEFAULT_TIME_ZONE): SQL {
  const zone = safeTimeZone(tz);
  return sql`(now() AT TIME ZONE ${zone})::date`;
}
