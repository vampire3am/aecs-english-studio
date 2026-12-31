import { sql } from 'drizzle-orm';

/**
 * Shared timezone-aware daily streak/hearts update SQL for `students` mutations.
 * Uses each student's stored `time_zone` (defaulting to Asia/Kathmandu).
 */
export function dailyProgressSql(xp = 0, wrong = false) {
  const localToday = sql`(now() AT TIME ZONE COALESCE(time_zone, 'Asia/Kathmandu'))::date`;
  return {
    hearts: sql`greatest(0,(case when last_active_date=(${localToday})::text then hearts else 5 end)-${wrong ? 1 : 0})`,
    streak: sql`case when last_active_date=(${localToday})::text then streak when last_active_date=((${localToday})-1)::text then streak+1 else 1 end`,
    lastActiveDate: sql`(${localToday})::text`,
    xp: sql`xp+${xp}`,
  };
}
