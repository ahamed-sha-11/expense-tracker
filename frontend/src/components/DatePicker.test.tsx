import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { DateTimeParts } from "../lib/dates";
import { DatePicker } from "./DatePicker";

const NOV_30_EVENING: DateTimeParts = { year: 2026, month: 11, day: 30, hour: 19, minute: 30 };
const TODAY = { year: 2026, month: 12, day: 6 };

function renderPicker(mode: "date" | "datetime", onChange: (value: DateTimeParts) => void) {
  return render(
    <div>
      <span id="label">When</span>
      <DatePicker labelId="label" mode={mode} value={NOV_30_EVENING} onChange={onChange} today={TODAY} />
    </div>,
  );
}

describe("DatePicker", function () {
  it("shows the current value on the button", function () {
    renderPicker("datetime", vi.fn());
    expect(screen.getByRole("button", { name: /when/i })).toHaveTextContent("30 Nov 2026, 7:30 pm");
  });

  it("in date mode, picking a day saves it and closes", async function () {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPicker("date", onChange);

    await user.click(screen.getByRole("button", { name: /when/i }));
    expect(screen.getByRole("dialog", { name: /choose a date/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 November 2026" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "12 November 2026" }));

    expect(onChange).toHaveBeenCalledWith({ ...NOV_30_EVENING, day: 12 });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves between months", async function () {
    const user = userEvent.setup();
    renderPicker("date", vi.fn());

    await user.click(screen.getByRole("button", { name: /when/i }));
    await user.click(screen.getByRole("button", { name: "Next month" }));

    expect(screen.getByText("December 2026")).toBeInTheDocument();
  });

  it("in date-time mode, saves the day and time only when Done is pressed", async function () {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPicker("datetime", onChange);

    await user.click(screen.getByRole("button", { name: /when/i }));
    await user.click(screen.getByRole("button", { name: "29 November 2026" }));
    expect(onChange).not.toHaveBeenCalled();

    const hour = screen.getByRole("textbox", { name: "Hour" });
    await user.clear(hour);
    await user.type(hour, "8");
    const minute = screen.getByRole("textbox", { name: "Minute" });
    await user.clear(minute);
    await user.type(minute, "05");
    await user.click(screen.getByRole("button", { name: "am" }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(onChange).toHaveBeenCalledWith({ year: 2026, month: 11, day: 29, hour: 8, minute: 5 });
  });

  it("Today jumps to today's date", async function () {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPicker("date", onChange);

    await user.click(screen.getByRole("button", { name: /when/i }));
    await user.click(screen.getByRole("button", { name: "Today" }));

    expect(onChange).toHaveBeenCalledWith({ ...NOV_30_EVENING, year: 2026, month: 12, day: 6 });
  });

  it("closes on Escape without saving", async function () {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderPicker("datetime", onChange);

    await user.click(screen.getByRole("button", { name: /when/i }));
    await user.click(screen.getByRole("button", { name: "29 November 2026" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
