// Turns the monthly report into the rows the charts draw.

import type { Category, CategoryTotal, DayTotal } from "../api/types";
import { daysInMonth } from "./dates";
import { toNumber } from "./money";

export interface ChartItem {
  label: string;
  value: number;
}

// Spending grouped into 1–7, 8–14, 15–21, 22–28 and whatever days are left
export function weekTotals(days: DayTotal[], year: number, month: number): ChartItem[] {
  const lastDay = daysInMonth(year, month);
  const weeks: ChartItem[] = [];

  for (let start = 1; start <= lastDay; start = start + 7) {
    const end = Math.min(start + 6, lastDay);
    let total = 0;

    for (const entry of days) {
      if (entry.day >= start && entry.day <= end) {
        total = total + toNumber(entry.spent);
      }
    }

    weeks.push({ label: start + "–" + end, value: total });
  }

  return weeks;
}

// Spending per category, biggest first, using category names instead of ids
export function categoryTotals(totals: CategoryTotal[], categories: Category[]): ChartItem[] {
  const namesById = new Map<number, string>();
  for (const category of categories) {
    namesById.set(category.id, category.name);
  }

  const items: ChartItem[] = [];
  for (const total of totals) {
    const value = toNumber(total.spent);
    if (value <= 0) {
      continue;
    }
    const name = namesById.get(total.category) ?? "Unknown";
    items.push({ label: name, value: value });
  }

  items.sort(function (a, b) {
    return b.value - a.value;
  });

  return items;
}

// Change from one month to the next, worded for people: "₹3,500 more than October"
export function describeChange(current: number, previous: number, previousMonthName: string, format: (value: number) => string): string {
  const difference = current - previous;
  if (difference === 0) {
    return "Same as " + previousMonthName;
  }
  if (difference > 0) {
    return format(difference) + " more than " + previousMonthName;
  }
  return format(Math.abs(difference)) + " less than " + previousMonthName;
}
