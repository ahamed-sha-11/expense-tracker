// A calendar that matches the app's look, used instead of the browser's date input.
// "date" mode picks a day. "datetime" mode adds an hour, minute and am/pm row.

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { calendarDays, hour12Text, readTime } from "../lib/calendar";
import { formatClock, formatLongDate, MONTH_NAMES, sameDay } from "../lib/dates";
import { shouldOpenUpwards } from "../lib/popoverPlacement";
import type { DateParts, DateTimeParts } from "../lib/dates";
import { CalendarIcon } from "./Icons";

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

interface DatePickerProps {
  labelId: string;
  mode: "date" | "datetime";
  value: DateTimeParts;
  onChange: (value: DateTimeParts) => void;
  today: DateParts;
  align?: "left" | "right";
}

export function DatePicker({ labelId, mode, value, onChange, today, align = "left" }: DatePickerProps) {
  const withTime = mode === "datetime";
  const valueId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateTimeParts>(value);
  const [viewYear, setViewYear] = useState(value.year);
  const [viewMonth, setViewMonth] = useState(value.month);
  const [hourText, setHourText] = useState(hour12Text(value.hour));
  const [minuteText, setMinuteText] = useState(String(value.minute).padStart(2, "0"));
  const [isPm, setIsPm] = useState(value.hour >= 12);
  const [openUp, setOpenUp] = useState(false);

  let triggerText = formatLongDate(value);
  if (withTime) {
    triggerText = triggerText + ", " + formatClock(value.hour, value.minute);
  }

  // Close without saving when clicking outside
  useEffect(
    function () {
      if (!open) {
        return;
      }
      function handleMouseDown(event: MouseEvent) {
        const root = rootRef.current;
        if (root !== null && !root.contains(event.target as Node)) {
          setOpen(false);
        }
      }
      document.addEventListener("mousedown", handleMouseDown);
      return function () {
        document.removeEventListener("mousedown", handleMouseDown);
      };
    },
    [open],
  );

  // Put keyboard focus on the chosen day when the calendar opens
  useEffect(
    function () {
      if (open && gridRef.current !== null) {
        const chosen = gridRef.current.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
        if (chosen !== null) {
          chosen.focus();
        }
      }
    },
    [open],
  );

  function openCalendar() {
    setDraft(value);
    setViewYear(value.year);
    setViewMonth(value.month);
    setHourText(hour12Text(value.hour));
    setMinuteText(String(value.minute).padStart(2, "0"));
    setIsPm(value.hour >= 12);
    let panelHeight = 380;
    if (withTime) {
      panelHeight = 440;
    }
    setOpenUp(shouldOpenUpwards(triggerRef.current, panelHeight));
    setOpen(true);
  }

  function closeCalendar() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function showMonth(step: number) {
    let month = viewMonth + step;
    let year = viewYear;
    if (month < 1) {
      month = 12;
      year = year - 1;
    }
    if (month > 12) {
      month = 1;
      year = year + 1;
    }
    setViewMonth(month);
    setViewYear(year);
  }

  function pickDay(day: DateParts) {
    const updated: DateTimeParts = { ...draft, year: day.year, month: day.month, day: day.day };
    setViewYear(day.year);
    setViewMonth(day.month);

    if (withTime) {
      setDraft(updated);
      return;
    }
    onChange(updated);
    closeCalendar();
  }

  function pickToday() {
    pickDay(today);
  }

  function finish() {
    const time = readTime(hourText, minuteText, isPm);
    onChange({ ...draft, hour: time.hour, minute: time.minute });
    closeCalendar();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      // Stop here so a dialog around this picker stays open
      event.preventDefault();
      event.stopPropagation();
      closeCalendar();
    }
  }

  let popoverClass = "popover datepicker-panel";
  if (align === "right") {
    popoverClass = popoverClass + " align-right";
  }
  if (openUp) {
    popoverClass = popoverClass + " open-up";
  }

  return (
    <div className="datepicker" ref={rootRef} onKeyDown={handleKeyDown}>
      <button
        type="button"
        ref={triggerRef}
        className="picklist-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId + " " + valueId}
        onClick={function () {
          if (open) {
            closeCalendar();
          } else {
            openCalendar();
          }
        }}
      >
        <span className="picklist-value figure" id={valueId}>{triggerText}</span>
        <CalendarIcon />
      </button>

      {open && (
        <div className={popoverClass} role="dialog" aria-label="Choose a date">
          <div className="datepicker-head">
            <button type="button" className="icon-button" aria-label="Previous month" onClick={function () { showMonth(-1); }}>
              ‹
            </button>
            <strong>{MONTH_NAMES[viewMonth - 1] + " " + viewYear}</strong>
            <button type="button" className="icon-button" aria-label="Next month" onClick={function () { showMonth(1); }}>
              ›
            </button>
          </div>

          <div className="datepicker-grid figure" ref={gridRef}>
            {WEEKDAY_LETTERS.map(function (letter, index) {
              return (
                <span className="datepicker-weekday" key={index} aria-hidden="true">
                  {letter}
                </span>
              );
            })}
            {calendarDays(viewYear, viewMonth).map(function (day) {
              let className = "datepicker-day";
              if (day.month !== viewMonth) {
                className = className + " outside";
              }
              if (sameDay(day, today)) {
                className = className + " today";
              }
              return (
                <button
                  type="button"
                  key={day.year + "-" + day.month + "-" + day.day}
                  className={className}
                  aria-pressed={sameDay(day, draft)}
                  aria-label={day.day + " " + MONTH_NAMES[day.month - 1] + " " + day.year}
                  onClick={function () {
                    pickDay(day);
                  }}
                >
                  {day.day}
                </button>
              );
            })}
          </div>

          {withTime && (
            <div className="datepicker-time figure">
              <span className="field-label">Time</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="Hour"
                value={hourText}
                onChange={function (event) {
                  setHourText(event.target.value);
                }}
              />
              <span>:</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                aria-label="Minute"
                value={minuteText}
                onChange={function (event) {
                  setMinuteText(event.target.value);
                }}
              />
              <div className="meridiem" role="group" aria-label="Morning or evening">
                <button type="button" aria-pressed={!isPm} onClick={function () { setIsPm(false); }}>
                  am
                </button>
                <button type="button" aria-pressed={isPm} onClick={function () { setIsPm(true); }}>
                  pm
                </button>
              </div>
            </div>
          )}

          <div className="datepicker-foot">
            <button type="button" className="button-quiet" onClick={pickToday}>
              Today
            </button>
            {withTime && (
              <button type="button" className="button-primary" onClick={finish}>
                Done
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
