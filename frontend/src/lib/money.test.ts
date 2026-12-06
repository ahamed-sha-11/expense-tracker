import { describe, expect, it } from "vitest";
import { formatMoney, isValidAmount, niceAxisMax, percentKept, shortMoney } from "./money";

describe("formatMoney", function () {
  it("shows whole rupees without paise", function () {
    expect(formatMoney(62000)).toBe("₹62,000");
  });

  it("shows paise when there are some", function () {
    expect(formatMoney(640.5)).toBe("₹640.50");
  });

  it("uses Indian digit grouping for lakhs", function () {
    expect(formatMoney(1234567)).toBe("₹12,34,567");
  });
});

describe("shortMoney", function () {
  it("keeps small values and zero as they are", function () {
    expect(shortMoney(0)).toBe("0");
    expect(shortMoney(500)).toBe("₹500");
  });

  it("shortens thousands", function () {
    expect(shortMoney(20000)).toBe("₹20k");
    expect(shortMoney(2500)).toBe("₹2.5k");
  });
});

describe("niceAxisMax", function () {
  it("rounds up to a value whose quarter steps are round", function () {
    expect(niceAxisMax(18000)).toBe(20000);
    expect(niceAxisMax(24580)).toBe(40000);
    expect(niceAxisMax(4880)).toBe(8000);
    expect(niceAxisMax(950)).toBe(1000);
  });

  it("never goes below the biggest value", function () {
    const values = [1, 7, 99, 101, 1234, 9999, 55555, 123456];
    for (const value of values) {
      expect(niceAxisMax(value)).toBeGreaterThanOrEqual(value);
    }
  });

  it("gives a usable axis when there is nothing to draw", function () {
    expect(niceAxisMax(0)).toBe(1000);
  });
});

describe("percentKept", function () {
  it("is the share of income not spent, to one decimal", function () {
    expect(percentKept(62000, 43580)).toBe(29.7);
  });

  it("is negative when more went out than came in", function () {
    expect(percentKept(1000, 1500)).toBe(-50);
  });

  it("is null when nothing came in", function () {
    expect(percentKept(0, 300)).toBeNull();
  });
});

describe("isValidAmount", function () {
  it("accepts positive amounts with up to two decimals", function () {
    expect(isValidAmount("640")).toBe(true);
    expect(isValidAmount("640.5")).toBe(true);
    expect(isValidAmount(" 640.50 ")).toBe(true);
  });

  it("rejects zero, negatives, words and too many decimals", function () {
    expect(isValidAmount("0")).toBe(false);
    expect(isValidAmount("-5")).toBe(false);
    expect(isValidAmount("abc")).toBe(false);
    expect(isValidAmount("1.234")).toBe(false);
    expect(isValidAmount("")).toBe(false);
  });

  it("rejects amounts too big for the database column", function () {
    expect(isValidAmount("12345678901")).toBe(false);
  });
});
