// Calendar maths used by the date picker.

import type { DateParts } from "./dates";

// Reads the hour and minute boxes, keeping them inside sensible limits.
// Returns a 24-hour clock time.
export function readTime(hourText: string, minuteText: string, isPm: boolean): { hour: number; minute: number } {
  let hour12 = parseInt(hourText, 10);
  let minute = parseInt(minuteText, 10);

  if (isNaN(hour12) || hour12 < 1 || hour12 > 12) {
    hour12 = 12;
  }
  if (isNaN(minute) || minute < 0) {
    minute = 0;
  }
  if (minute > 59) {
    minute = 59;
  }

  let hour = hour12 % 12;
  if (isPm) {
    hour = hour + 12;
  }
  return { hour: hour, minute: minute };
}

// The 42 days (six weeks) shown for a month, starting on the Sunday on or before the 1st
export function calendarDays(year: number, month: number): DateParts[] {
  const firstOfMonth = new Date(year, month - 1, 1);
  const startOffset = firstOfMonth.getDay();
  const days: DateParts[] = [];

  for (let index = 0; index < 42; index++) {
    const date = new Date(year, month - 1, 1 - startOffset + index);
    days.push({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });
  }

  return days;
}

// "7" for 7 pm, "12" for midnight and noon
export function hour12Text(hour: number): string {
  let hour12 = hour % 12;
  if (hour12 === 0) {
    hour12 = 12;
  }
  return String(hour12);
}
