// Calendar maths in a given IANA time zone, without a date library.
// Safe to import from both server and client code.

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string) {
  let f = partsFormatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatters.set(timeZone, f);
  }
  return f;
}

export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Wall-clock parts of a moment in a time zone. Month is 1–12. */
export function zonedParts(date: Date, timeZone: string) {
  const out: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(date)) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return { year: out.year, month: out.month, day: out.day, hour: out.hour, minute: out.minute };
}

/** "YYYY-MM-DD" for the day a moment falls on in a time zone. */
export function dayKey(date: Date, timeZone: string) {
  const { year, month, day } = zonedParts(date, timeZone);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function offsetMs(date: Date, timeZone: string) {
  const p = zonedParts(date, timeZone);
  const second = date.getUTCSeconds();
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, second) - (date.getTime() - date.getUTCMilliseconds());
}

/** The moment local midnight starts on a calendar day in a time zone. Month is 1–12 and may overflow. */
export function zonedMidnight(year: number, month: number, day: number, timeZone: string) {
  const guess = new Date(Date.UTC(year, month - 1, day));
  const first = new Date(guess.getTime() - offsetMs(guess, timeZone));
  // Correct once more in case the offset differs at the result (DST changes).
  return new Date(guess.getTime() - offsetMs(first, timeZone));
}

export function startOfMonth(year: number, month: number, timeZone: string) {
  return zonedMidnight(year, month, 1, timeZone);
}

export function startOfYear(year: number, timeZone: string) {
  return zonedMidnight(year, 1, 1, timeZone);
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Day of the week (0 = Sunday) of a calendar date. */
export function weekday(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function monthName(month: number) {
  return MONTHS[month - 1];
}

/** Monday-based week number since the epoch, for a "YYYY-MM-DD" key. */
function weekIndex(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  // 1970-01-01 was a Thursday; shift so weeks start on Monday.
  return Math.floor((days + 3) / 7);
}

/**
 * Consecutive weeks (Monday–Sunday), ending this week or last week, with at
 * least one film watched. A week that hasn't had a film yet doesn't break it.
 */
export function weekStreak(dayKeys: string[], todayKey: string) {
  const weeks = new Set(dayKeys.map(weekIndex));
  let week = weekIndex(todayKey);
  if (!weeks.has(week)) week -= 1;
  let streak = 0;
  while (weeks.has(week)) {
    streak += 1;
    week -= 1;
  }
  return streak;
}

/** Formats a date for display in a time zone. */
export function formatDate(date: Date | string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleDateString("en-GB", { timeZone, ...options });
}
