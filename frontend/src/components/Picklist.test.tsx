import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Picklist } from "./Picklist";
import type { PicklistOption } from "./Picklist";

const FRUIT: PicklistOption[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry" },
];

function Harness({ options, searchable }: { options: PicklistOption[]; searchable?: boolean }) {
  const [value, setValue] = useState(options[0].value);
  return (
    <div>
      <span id="label">Fruit</span>
      <Picklist labelId="label" options={options} value={value} onChange={setValue} searchable={searchable} />
      <p data-testid="chosen">{value}</p>
    </div>
  );
}

describe("Picklist", function () {
  it("shows the chosen option and opens a list on click", async function () {
    const user = userEvent.setup();
    render(<Harness options={FRUIT} />);

    const trigger = screen.getByRole("button", { name: /fruit/i });
    expect(trigger).toHaveTextContent("Apple");

    await user.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Apple" })).toHaveAttribute("aria-selected", "true");
  });

  it("picks an option with the mouse and closes", async function () {
    const user = userEvent.setup();
    render(<Harness options={FRUIT} />);

    await user.click(screen.getByRole("button", { name: /fruit/i }));
    await user.click(screen.getByRole("option", { name: "Cherry" }));

    expect(screen.getByTestId("chosen")).toHaveTextContent("c");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("works with the keyboard alone", async function () {
    const user = userEvent.setup();
    render(<Harness options={FRUIT} />);

    screen.getByRole("button", { name: /fruit/i }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByTestId("chosen")).toHaveTextContent("b");
    expect(screen.getByRole("button", { name: /fruit/i })).toHaveFocus();
  });

  it("closes on Escape without changing the value", async function () {
    const user = userEvent.setup();
    render(<Harness options={FRUIT} />);

    await user.click(screen.getByRole("button", { name: /fruit/i }));
    await user.keyboard("{ArrowDown}{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByTestId("chosen")).toHaveTextContent("a");
  });

  it("filters a searchable list as you type", async function () {
    const user = userEvent.setup();
    const zones: PicklistOption[] = [
      { value: "Asia/Kolkata", label: "Asia/Kolkata" },
      { value: "America/New_York", label: "America/New York" },
      { value: "Europe/London", label: "Europe/London" },
    ];
    render(<Harness options={zones} searchable={true} />);

    await user.click(screen.getByRole("button", { name: /fruit/i }));
    await user.keyboard("new");

    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("chosen")).toHaveTextContent("America/New_York");
  });

  it("says so when nothing matches", async function () {
    const user = userEvent.setup();
    render(<Harness options={FRUIT} searchable={true} />);

    await user.click(screen.getByRole("button", { name: /fruit/i }));
    await user.keyboard("zzz");

    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText(/nothing matches/i)).toBeInTheDocument();
  });
});

describe("Picklist action row", function () {
  function ActionHarness({ onAction }: { onAction: () => void }) {
    const [value, setValue] = useState("a");
    return (
      <div>
        <span id="label">Fruit</span>
        <Picklist
          labelId="label"
          options={FRUIT}
          value={value}
          onChange={setValue}
          action={{ label: "+ Add fruit", onSelect: onAction }}
        />
        <p data-testid="chosen">{value}</p>
      </div>
    );
  }

  it("shows the action last and runs it on click without changing the value", async function () {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<ActionHarness onAction={onAction} />);

    await user.click(screen.getByRole("button", { name: /fruit/i }));
    const rows = screen.getAllByRole("option");
    expect(rows[rows.length - 1]).toHaveTextContent("+ Add fruit");

    await user.click(screen.getByRole("option", { name: "+ Add fruit" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("chosen")).toHaveTextContent("a");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("can be reached with the arrow keys", async function () {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<ActionHarness onAction={onAction} />);

    screen.getByRole("button", { name: /fruit/i }).focus();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");

    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
