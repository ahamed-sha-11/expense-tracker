import { describe, expect, it } from "vitest";
import { formatMoney } from "./money";
import { categoryTotals, describeChange, weekTotals } from "./report";

describe("weekTotals", function () {
  it("groups a 30-day month into five buckets, the last one short", function () {
    const days = [
      { day: 1, spent: "18000.00", earned: "62000.00" },
      { day: 7, spent: "100.00", earned: "0" },
      { day: 8, spent: "250.50", earned: "0" },
      { day: 30, spent: "40.00", earned: "0" },
    ];
    const weeks = weekTotals(days, 2026, 11);

    expect(weeks).toEqual([
      { label: "1–7", value: 18100 },
      { label: "8–14", value: 250.5 },
      { label: "15–21", value: 0 },
      { label: "22–28", value: 0 },
      { label: "29–30", value: 40 },
    ]);
  });

  it("gives exactly four weeks for a 28-day February", function () {
    const weeks = weekTotals([], 2026, 2);
    expect(weeks.map(function (week) { return week.label; })).toEqual(["1–7", "8–14", "15–21", "22–28"]);
  });
});

describe("categoryTotals", function () {
  const categories = [
    { id: -1, name: "Miscellaneous", is_default: true },
    { id: 4, name: "Groceries", is_default: false },
    { id: 9, name: "Rent", is_default: false },
  ];

  it("names each category and sorts biggest first", function () {
    const totals = [
      { category: 4, spent: "8420.00" },
      { category: 9, spent: "18000.00" },
      { category: -1, spent: "1000.00" },
    ];
    expect(categoryTotals(totals, categories)).toEqual([
      { label: "Rent", value: 18000 },
      { label: "Groceries", value: 8420 },
      { label: "Miscellaneous", value: 1000 },
    ]);
  });

  it("leaves out categories with nothing spent and labels unknown ids", function () {
    const totals = [
      { category: 4, spent: "0.00" },
      { category: 77, spent: "50.00" },
    ];
    expect(categoryTotals(totals, categories)).toEqual([{ label: "Unknown", value: 50 }]);
  });
});

describe("describeChange", function () {
  it("words increases, decreases and no change", function () {
    expect(describeChange(62000, 58500, "October", formatMoney)).toBe("₹3,500 more than October");
    expect(describeChange(43580, 47900, "October", formatMoney)).toBe("₹4,320 less than October");
    expect(describeChange(10, 10, "October", formatMoney)).toBe("Same as October");
  });
});
