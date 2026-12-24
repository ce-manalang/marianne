import {
  dayTitle,
  dueInstant,
  habitsDueOn,
  isDueOn,
  isValidTimeZone,
  localDate,
} from "@/lib/habits/schedule";

const MANILA = "Asia/Manila";
const NEW_YORK = "America/New_York";
const daily = { days: [0, 1, 2, 3, 4, 5, 6], time_of_day: "06:00:00", paused_at: null };
const weekdays = { ...daily, days: [1, 2, 3, 4, 5] };

describe("localDate", () => {
  it("changes at midnight in the user's timezone, not UTC", () => {
    expect(localDate(new Date("2026-12-20T15:59:59Z"), MANILA)).toBe("2026-12-20");
    expect(localDate(new Date("2026-12-20T16:00:00Z"), MANILA)).toBe("2026-12-21");
  });

  it("crosses the year boundary", () => {
    expect(localDate(new Date("2026-12-31T16:00:00Z"), MANILA)).toBe("2027-01-01");
  });
});

describe("dayTitle", () => {
  it("matches the titles used in Basecamp", () => {
    expect(dayTitle("2026-12-20")).toBe("day 354 – dec 20");
    expect(dayTitle("2026-12-21")).toBe("day 355 – dec 21");
  });

  it("handles the first day and leap years", () => {
    expect(dayTitle("2027-01-01")).toBe("day 1 – jan 1");
    expect(dayTitle("2028-12-31")).toBe("day 366 – dec 31");
  });
});

describe("isDueOn", () => {
  it("follows the chosen weekdays", () => {
    expect(isDueOn(weekdays, "2026-12-25")).toBe(true); // Friday
    expect(isDueOn(weekdays, "2026-12-26")).toBe(false); // Saturday
    expect(isDueOn(weekdays, "2026-12-27")).toBe(false); // Sunday
  });

  it("skips paused habits and keeps the order", () => {
    const habits = [
      { ...daily, name: "b" },
      { ...daily, name: "paused", paused_at: "2026-12-01T00:00:00Z" },
      { ...daily, name: "a" },
    ];
    expect(habitsDueOn(habits, "2026-12-25").map((h) => h.name)).toEqual(["b", "a"]);
  });
});

describe("dueInstant", () => {
  const iso = (date: string, time: string, zone: string) => dueInstant(date, time, zone).toISOString();

  it("converts Manila time, including times on the previous UTC day", () => {
    expect(iso("2026-12-21", "09:00", MANILA)).toBe("2026-12-21T01:00:00.000Z");
    expect(iso("2026-12-21", "00:00:00", MANILA)).toBe("2026-12-20T16:00:00.000Z");
    expect(iso("2026-12-21", "23:59", MANILA)).toBe("2026-12-21T15:59:00.000Z");
  });

  it("follows daylight saving", () => {
    expect(iso("2026-01-15", "09:00", NEW_YORK)).toBe("2026-01-15T14:00:00.000Z");
    expect(iso("2026-07-15", "09:00", NEW_YORK)).toBe("2026-07-15T13:00:00.000Z");
  });

  it("moves a skipped time forward, and uses the first of a repeated time", () => {
    expect(iso("2026-03-08", "02:30", NEW_YORK)).toBe("2026-03-08T07:30:00.000Z"); // 03:30 EDT
    expect(iso("2026-11-01", "01:30", NEW_YORK)).toBe("2026-11-01T05:30:00.000Z"); // 01:30 EDT
  });

  it("round-trips to the same local date everywhere", () => {
    for (const zone of [MANILA, NEW_YORK, "Pacific/Kiritimati", "Pacific/Pago_Pago", "Asia/Kolkata"]) {
      for (const time of ["00:00", "12:00", "23:59"]) {
        expect(localDate(dueInstant("2026-12-31", time, zone), zone)).toBe("2026-12-31");
      }
    }
  });
});

describe("isValidTimeZone", () => {
  it("accepts real zones only", () => {
    expect(isValidTimeZone(MANILA)).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
