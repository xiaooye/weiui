import { describe, expect, it } from "vitest";
import { formatDates, fromLocalDate, isCalendarDate, isDateRange, toLocalDate } from "../dates";
import { evaluate } from "../expr";

describe("calendar dates", () => {
  it("takes YYYY-MM-DD of a day that exists, and ranges in order with nothing else", () => {
    expect(isCalendarDate("2024-02-29")).toBe(true);
    expect(isCalendarDate("2026-02-29")).toBe(false);
    expect(isCalendarDate("2026-04-31")).toBe(false);
    expect(isCalendarDate("2026-3-5")).toBe(false);
    expect(isCalendarDate("2026-03-05T00:00:00Z")).toBe(false);
    expect(isCalendarDate(20260305)).toBe(false);
    expect(isDateRange({ start: "2026-03-05", end: "2026-03-05" })).toBe(true);
    expect(isDateRange({ start: "2026-03-06", end: "2026-03-05" })).toBe(false);
    expect(isDateRange({ start: "2026-03-05" })).toBe(false);
    expect(isDateRange({ start: "2026-03-05", end: "2026-03-06", note: "" })).toBe(false);
  });

  it("is the same day as a local Date and back, early years included", () => {
    for (const day of ["2026-03-05", "2024-12-31", "0099-01-01", "1970-01-01"]) {
      const date = toLocalDate(day) as Date;
      expect([date.getHours(), date.getMinutes()]).toEqual([0, 0]);
      expect(fromLocalDate(date)).toBe(day);
    }
    expect(toLocalDate("2026-02-30")).toBeUndefined();
  });

  it("reads as the same day in every time zone, in the locale's words", () => {
    expect(formatDates("2026-03-05", "de-DE")).toBe("05.03.2026");
    // Intl spaces a range with thin spaces.
    expect(
      formatDates({ start: "2026-03-02", end: "2026-03-04" }, "en-US")?.replace(/\s/gu, " "),
    ).toBe("Mar 2 – 4, 2026");
    expect(formatDates("March 5", "en")).toBeUndefined();
    for (const timeZone of ["Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
      const shown = evaluate(
        { op: "formatDate", args: [{ ref: "/day" }], options: { dateStyle: "long" } },
        {
          data: { day: "2026-03-05" },
          scope: undefined,
          locale: "en-US",
          timeZone,
          maxString: 100,
        },
      );
      expect(shown).toBe("March 5, 2026");
    }
  });
});
