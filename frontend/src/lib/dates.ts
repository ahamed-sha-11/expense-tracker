// Date helpers. Everything is shown in the user's own timezone (from /users/me),
// not the browser's, so the numbers match the backend's monthly totals.

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// month is 1–12 everywhere in this file
export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface DateTimeParts extends DateParts {
  hour: number;   // 0–23
  minute: number;
}

export interface YearMonth {
  year: number;
  month: number;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

// Reads the calendar date and clock time of a moment, as seen in one timezone
export function partsInZone(moment: Date, timeZone: string): DateTimeParts {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  });

  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(moment)) {
    if (part.type !== "literal") {
      values[part.type] = Number(part.value);
    }
  }

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
  };
}

export function nowInZone(timeZone: string): DateTimeParts {
  return partsInZone(new Date(), timeZone);
}

export function previousMonth(current: YearMonth): YearMonth {
  if (current.month === 1) {
    return { year: current.year - 1, month: 12 };
  }
  return { year: current.year, month: current.month - 1 };
}

export function nextMonth(current: YearMonth): YearMonth {
  if (current.month === 12) {
    return { year: current.year + 1, month: 1 };
  }
  return { year: current.year, month: current.month + 1 };
}

export function isSameMonth(a: YearMonth, b: YearMonth): boolean {
  return a.year === b.year && a.month === b.month;
}

// The backend's monthly report and comparison accept years 2000 to 2100 only
export const EARLIEST_REPORT_MONTH: YearMonth = { year: 2000, month: 1 };

export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this month
  return new Date(year, month, 0).getDate();
}

export function monthLabel(value: YearMonth): string {
  return MONTH_NAMES[value.month - 1] + " " + value.year;
}

// "30 Nov, 7:30 pm"
export function formatShortDateTime(iso: string, timeZone: string): string {
  const parts = partsInZone(new Date(iso), timeZone);
  return parts.day + " " + MONTH_NAMES[parts.month - 1].slice(0, 3) + ", " + formatClock(parts.hour, parts.minute);
}

// "7:30 pm"
export function formatClock(hour: number, minute: number): string {
  let hour12 = hour % 12;
  if (hour12 === 0) {
    hour12 = 12;
  }
  const meridiem = hour >= 12 ? "pm" : "am";
  return hour12 + ":" + pad(minute) + " " + meridiem;
}

// "30 Nov 2026"
export function formatLongDate(parts: DateParts): string {
  return parts.day + " " + MONTH_NAMES[parts.month - 1].slice(0, 3) + " " + parts.year;
}

// "2026-11-01", the format the transaction filters expect
export function toApiDate(parts: DateParts): string {
  return parts.year + "-" + pad(parts.month) + "-" + pad(parts.day);
}

// "2026-11-30T19:30:00" with no timezone: the backend treats it as the user's own timezone
export function toApiDateTime(parts: DateTimeParts): string {
  return toApiDate(parts) + "T" + pad(parts.hour) + ":" + pad(parts.minute) + ":00";
}

export function sameDay(a: DateParts, b: DateParts): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}
