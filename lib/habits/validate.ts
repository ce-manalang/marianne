import { isValidTimeZone } from "@/lib/habits/schedule";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export type HabitInput = {
  name: string;
  prompt: string;
  days: number[];
  time_of_day: string;
};

export type SettingsInput = {
  timezone: string;
  journal_reminder_time: string;
};

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

export function parseHabit(formData: FormData): Parsed<HabitInput> {
  const name = String(formData.get("name") ?? "").trim();
  // Browsers submit textarea line breaks as CRLF.
  const prompt = String(formData.get("prompt") ?? "").replace(/\r\n/g, "\n").trim();
  const time_of_day = String(formData.get("time_of_day") ?? "").slice(0, 5);
  const rawDays = formData.getAll("days").map(String);
  const days = [...new Set(rawDays.map(Number))].sort();

  if (!name) return { ok: false, message: "Give the habit a name." };
  if (name.length > 80) return { ok: false, message: "Keep the name under 80 characters." };
  if (prompt.length > 500) return { ok: false, message: "Keep the question under 500 characters." };
  if (rawDays.length === 0) return { ok: false, message: "Pick at least one day." };
  if (!rawDays.every((day) => /^[0-6]$/.test(day))) return { ok: false, message: "Pick valid days." };
  if (!TIME_RE.test(time_of_day)) return { ok: false, message: "Enter a time." };

  return { ok: true, value: { name, prompt, days, time_of_day } };
}

export function parseSettings(formData: FormData): Parsed<SettingsInput> {
  const timezone = String(formData.get("timezone") ?? "");
  const journal_reminder_time = String(formData.get("journal_reminder_time") ?? "").slice(0, 5);

  if (!isValidTimeZone(timezone)) return { ok: false, message: "Pick a valid timezone." };
  if (!TIME_RE.test(journal_reminder_time)) return { ok: false, message: "Enter a reminder time." };

  return { ok: true, value: { timezone, journal_reminder_time } };
}
