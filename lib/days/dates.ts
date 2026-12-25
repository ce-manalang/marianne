/** Helpers for plain "YYYY-MM-DD" dates. */

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // The second check rejects dates like 2026-02-30, which would roll over.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function addDays(date: string, count: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

/** Pages exist from 2000 up to tomorrow. */
export function canOpen(date: string, today: string) {
  return isDate(date) && date >= "2000-01-01" && date <= addDays(today, 1);
}

/** Today has one address, "/", so it never shows two copies of the same page. */
export function dayPath(date: string, today: string) {
  return date === today ? "/" : `/day/${date}`;
}

/** Where the "move" button sends an unfinished to-do. */
export function moveTarget(date: string, today: string) {
  if (date < today) return { date: today, label: "today" };
  if (date === today) return { date: addDays(today, 1), label: "tomorrow" };
  return null;
}
