/**
 * Pure schedule logic. Dates are plain "YYYY-MM-DD" strings in the user's
 * timezone; only dueInstant() converts to a real moment in time.
 */
export type Schedule = {
  /** 0 = Sunday ... 6 = Saturday */
  days: number[];
  /** Local time, "HH:MM" or "HH:MM:SS" */
  time_of_day: string;
  paused_at: string | null;
};

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function wallClock(instant: Date, timeZone: string) {
  let formatter = partsFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsFormatters.set(timeZone, formatter);
  }
  return Object.fromEntries(
    formatter.formatToParts(instant).map((part) => [part.type, part.value]),
  );
}

export function isValidTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone !== "";
  } catch {
    return false;
  }
}

/** The calendar date at `instant` in `timeZone`. */
export function localDate(instant: Date, timeZone: string) {
  const p = wallClock(instant, timeZone);
  return `${p.year}-${p.month}-${p.day}`;
}

export function weekdayOf(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Day of the year, starting at 1. */
export function dayOfYear(date: string) {
  const year = Number(date.slice(0, 4));
  return (Date.parse(`${date}T00:00:00Z`) - Date.UTC(year, 0, 1)) / 86_400_000 + 1;
}

/** "day 355 – dec 21" */
export function dayTitle(date: string) {
  const monthDay = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
  return `day ${dayOfYear(date)} – ${monthDay.toLowerCase()}`;
}

export function isDueOn(schedule: Schedule, date: string) {
  return schedule.paused_at === null && schedule.days.includes(weekdayOf(date));
}

export function habitsDueOn<T extends Schedule>(habits: T[], date: string) {
  return habits.filter((habit) => isDueOn(habit, date));
}

/**
 * The UTC instant of a local date and time. If clocks skip that time (daylight
 * saving), it moves forward by the skipped amount. If it happens twice, the
 * first one wins.
 */
export function dueInstant(date: string, timeOfDay: string, timeZone: string) {
  const wall = Date.parse(`${date}T${timeOfDay.slice(0, 5)}:00Z`);
  const offsetAt = (ms: number) => {
    const p = wallClock(new Date(ms), timeZone);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms;
  };

  // Offsets a day either side cover any clock change near this time.
  const before = wall - offsetAt(wall - 86_400_000);
  const after = wall - offsetAt(wall + 86_400_000);
  const matches = [before, after].filter((ms) => ms + offsetAt(ms) === wall);

  return new Date(matches.length > 0 ? Math.min(...matches) : before);
}
