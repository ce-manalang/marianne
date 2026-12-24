import { DEFAULT_HABITS } from "@/lib/habits/defaults";
import { parseHabit, parseSettings } from "@/lib/habits/validate";

function form(fields: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    for (const item of [value].flat()) data.append(key, item);
  }
  return data;
}

const valid = { name: " pray ", prompt: "What?", days: ["5", "1", "1"], time_of_day: "06:00" };

describe("parseHabit", () => {
  it("trims, sorts and removes duplicate days", () => {
    expect(parseHabit(form(valid))).toEqual({
      ok: true,
      value: { name: "pray", prompt: "What?", days: [1, 5], time_of_day: "06:00" },
    });
  });

  it.each([
    ["an empty name", { name: "  " }],
    ["a long name", { name: "x".repeat(81) }],
    ["a long question", { prompt: "x".repeat(501) }],
    ["no days", { days: [] }],
    ["an unknown day", { days: ["7"] }],
    ["a blank day", { days: [""] }],
    ["a bad time", { time_of_day: "25:00" }],
    ["a missing time", { time_of_day: "" }],
  ])("rejects %s", (_label, change) => {
    expect(parseHabit(form({ ...valid, ...change })).ok).toBe(false);
  });
});

describe("parseSettings", () => {
  it("accepts a real timezone and time, and rejects others", () => {
    const ok = { timezone: "Asia/Manila", journal_reminder_time: "21:00" };
    expect(parseSettings(form(ok))).toEqual({ ok: true, value: ok });
    expect(parseSettings(form({ ...ok, timezone: "Nowhere" })).ok).toBe(false);
    expect(parseSettings(form({ ...ok, journal_reminder_time: "9pm" })).ok).toBe(false);
  });
});

describe("DEFAULT_HABITS", () => {
  it("has 11 valid habits with different names", () => {
    expect(new Set(DEFAULT_HABITS.map((h) => h.name)).size).toBe(11);
    for (const habit of DEFAULT_HABITS) {
      expect(parseHabit(form({ ...habit, days: habit.days.map(String) }))).toEqual({
        ok: true,
        value: habit,
      });
    }
  });
});
