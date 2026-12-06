import { describe, expect, it } from "vitest";
import { calendarDays, hour12Text, readTime } from "./calendar";

describe("calendarDays", function () {
  it("always gives six weeks starting on a Sunday", function () {
    const days = calendarDays(2026, 12);
    expect(days).toHaveLength(42);
    // 1 December 2026 is a Tuesday, so the grid starts on Sunday 29 November
    expect(days[0]).toEqual({ year: 2026, month: 11, day: 29 });
    expect(days[2]).toEqual({ year: 2026, month: 12, day: 1 });
  });

  it("starts on the 1st when the month begins on a Sunday", function () {
    expect(calendarDays(2026, 11)[0]).toEqual({ year: 2026, month: 11, day: 1 });
  });
});

describe("readTime", function () {
  it("turns 12-hour input into a 24-hour time", function () {
    expect(readTime("7", "30", true)).toEqual({ hour: 19, minute: 30 });
    expect(readTime("7", "30", false)).toEqual({ hour: 7, minute: 30 });
  });

  it("treats 12 am as midnight and 12 pm as noon", function () {
    expect(readTime("12", "00", false)).toEqual({ hour: 0, minute: 0 });
    expect(readTime("12", "00", true)).toEqual({ hour: 12, minute: 0 });
  });

  it("falls back to safe values for nonsense input", function () {
    expect(readTime("abc", "99", false)).toEqual({ hour: 0, minute: 59 });
    expect(readTime("13", "-4", true)).toEqual({ hour: 12, minute: 0 });
  });
});

describe("hour12Text", function () {
  it("shows the hour on a 12-hour clock", function () {
    expect(hour12Text(0)).toBe("12");
    expect(hour12Text(19)).toBe("7");
    expect(hour12Text(12)).toBe("12");
  });
});
