import { formatDays, formatTime } from "@/lib/habits/format";

it("names common day sets and lists the rest", () => {
  expect(formatDays([0, 1, 2, 3, 4, 5, 6])).toBe("Every day");
  expect(formatDays([1, 2, 3, 4, 5])).toBe("Weekdays");
  expect(formatDays([6, 0])).toBe("Weekends");
  expect(formatDays([5, 1])).toBe("Mon, Fri");
});

it("shows 12-hour times", () => {
  expect(["00:00:00", "09:05", "12:00", "23:59"].map(formatTime)).toEqual([
    "12:00 AM", "9:05 AM", "12:00 PM", "11:59 PM",
  ]);
});
