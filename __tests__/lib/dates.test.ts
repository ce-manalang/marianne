import { addDays, canOpen, dayPath, isDate, moveTarget } from "@/lib/days/dates";

it("accepts only real dates", () => {
  expect(["2026-12-25", "2028-02-29"].every(isDate)).toBe(true);
  expect(["2026-02-30", "2027-02-29", "2026-13-01", "today", "2026-1-1", ""].some(isDate)).toBe(false);
});

it("steps across months and years", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
});

it("opens days from 2000 up to tomorrow", () => {
  expect(canOpen("2027-01-01", "2026-12-31")).toBe(true);
  expect(canOpen("2027-01-02", "2026-12-31")).toBe(false);
  expect(canOpen("1999-12-31", "2026-12-31")).toBe(false);
});

it("links to today as the home page", () => {
  expect(dayPath("2026-12-25", "2026-12-25")).toBe("/");
  expect(dayPath("2026-12-24", "2026-12-25")).toBe("/day/2026-12-24");
});

it("moves past to-dos to today, and today's to tomorrow", () => {
  expect(moveTarget("2026-12-20", "2026-12-25")).toEqual({ date: "2026-12-25", label: "today" });
  expect(moveTarget("2026-12-25", "2026-12-25")).toEqual({ date: "2026-12-26", label: "tomorrow" });
  expect(moveTarget("2026-12-26", "2026-12-25")).toBeNull();
});
