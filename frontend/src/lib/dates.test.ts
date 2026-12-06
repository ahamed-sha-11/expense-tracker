import { describe, expect, it } from "vitest";
import {
  daysInMonth,
  formatClock,
  formatShortDateTime,
  nextMonth,
  partsInZone,
  previousMonth,
  toApiDate,
  toApiDateTime,
} from "./dates";

describe("partsInZone", function () {
  it("reads the clock time in the user's timezone, not UTC", function () {
    // 14:00 UTC is 19:30 in India
    const parts = partsInZone(new Date("2026-11-30T14:00:00Z"), "Asia/Kolkata");
    expect(parts).toEqual({ year: 2026, month: 11, day: 30, hour: 19, minute: 30 });
  });

  it("moves to the next day when the timezone is ahead", function () {
    const parts = partsInZone(new Date("2026-11-30T20:00:00Z"), "Asia/Kolkata");
    expect(parts.day).toBe(1);
    expect(parts.month).toBe(12);
  });

  it("uses 0 for midnight, not 24", function () {
    const parts = partsInZone(new Date("2026-11-30T18:30:00Z"), "Asia/Kolkata");
    expect(parts.hour).toBe(0);
  });
});

describe("previousMonth and nextMonth", function () {
  it("cross the year boundary", function () {
    expect(previousMonth({ year: 2026, month: 1 })).toEqual({ year: 2025, month: 12 });
    expect(nextMonth({ year: 2026, month: 12 })).toEqual({ year: 2027, month: 1 });
  });

  it("move by one month otherwise", function () {
    expect(previousMonth({ year: 2026, month: 11 })).toEqual({ year: 2026, month: 10 });
    expect(nextMonth({ year: 2026, month: 11 })).toEqual({ year: 2026, month: 12 });
  });
});

describe("daysInMonth", function () {
  it("knows month lengths and leap years", function () {
    expect(daysInMonth(2026, 11)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
  });
});

describe("formatting", function () {
  it("formats a transaction time in the user's timezone", function () {
    expect(formatShortDateTime("2026-11-30T14:00:00Z", "Asia/Kolkata")).toBe("30 Nov, 7:30 pm");
  });

  it("formats noon and midnight on a 12-hour clock", function () {
    expect(formatClock(0, 5)).toBe("12:05 am");
    expect(formatClock(12, 0)).toBe("12:00 pm");
  });

  it("builds the date and date-time strings the API expects", function () {
    expect(toApiDate({ year: 2026, month: 3, day: 7 })).toBe("2026-03-07");
    expect(toApiDateTime({ year: 2026, month: 11, day: 30, hour: 9, minute: 5 })).toBe("2026-11-30T09:05:00");
  });
});
