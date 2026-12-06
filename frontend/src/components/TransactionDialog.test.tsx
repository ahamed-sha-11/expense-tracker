import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import * as api from "../api/endpoints";
import { EXPENSE, INCOME } from "../api/types";
import type { Category, Transaction } from "../api/types";
import { TransactionDialog } from "./TransactionDialog";

vi.mock("../api/endpoints", function () {
  return {
    createTransaction: vi.fn(),
    updateTransaction: vi.fn(),
  };
});

const CATEGORIES: Category[] = [
  { id: -3, name: "I owe", is_default: true },
  { id: -2, name: "Owed to me", is_default: true },
  { id: -1, name: "Miscellaneous", is_default: true },
  { id: 4, name: "Groceries", is_default: false },
];

const SAVED: Transaction = {
  id: 12,
  amount: "640.00",
  transaction_type: EXPENSE,
  category: 4,
  note: "Weekly vegetables",
  transaction_date_time: "2026-11-30T14:00:00Z",
};

beforeEach(function () {
  vi.mocked(api.createTransaction).mockReset();
  vi.mocked(api.updateTransaction).mockReset();
});

describe("TransactionDialog", function () {
  it("refuses an empty amount without calling the server", async function () {
    const user = userEvent.setup();
    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(screen.getByText(/enter an amount above zero/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Amount" })).toHaveAttribute("aria-invalid", "true");
    expect(api.createTransaction).not.toHaveBeenCalled();
  });

  it("creates an income with the chosen category and note", async function () {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    vi.mocked(api.createTransaction).mockResolvedValue({ ...SAVED, id: 99 });

    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Income" }));
    await user.type(screen.getByRole("textbox", { name: "Amount" }), "4500");
    await user.click(screen.getByRole("button", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: "Groceries" }));
    await user.type(screen.getByRole("textbox", { name: "Note" }), "Freelance logo work");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(api.createTransaction).toHaveBeenCalledTimes(1);
    const body = vi.mocked(api.createTransaction).mock.calls[0][0];
    expect(body.amount).toBe("4500");
    expect(body.transaction_type).toBe(INCOME);
    expect(body.category).toBe(4);
    expect(body.note).toBe("Freelance logo work");
    expect(body.transaction_date_time).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00$/);
    expect(onSaved).toHaveBeenCalled();
  });

  it("starts money lent as an expense in Owed to me", function () {
    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "lent" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Expense" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /category/i })).toHaveTextContent("Owed to me");
  });

  it("when editing, sends only the fields that changed", async function () {
    const user = userEvent.setup();
    vi.mocked(api.updateTransaction).mockResolvedValue(SAVED);

    render(
      <TransactionDialog
        mode={{ kind: "edit", transaction: SAVED }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit transaction" })).toBeInTheDocument();
    const amount = screen.getByRole("textbox", { name: "Amount" });
    expect(amount).toHaveValue("640");

    await user.clear(amount);
    await user.type(amount, "700");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(api.updateTransaction).toHaveBeenCalledWith(12, { amount: "700" });
  });

  it("when editing without changes, saves without calling the server", async function () {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    render(
      <TransactionDialog
        mode={{ kind: "edit", transaction: SAVED }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(api.updateTransaction).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalled();
  });

  it("shows the server's field errors and keeps the dialog open", async function () {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    vi.mocked(api.createTransaction).mockRejectedValue(
      new ApiError(422, "Some fields are invalid", { note: "String should have at most 80 characters" }),
    );

    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    await user.type(screen.getByRole("textbox", { name: "Amount" }), "50");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Some fields are invalid");
    expect(screen.getByText("String should have at most 80 characters")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("closes on Escape", async function () {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={onClose}
        onSaved={vi.fn()}
      />,
    );

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("Escape inside an open picklist closes only the picklist", async function () {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={onClose}
        onSaved={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /category/i }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("adding a category from the dialog", function () {
  // Stands in for the page: keeps the category list and adds to it, like CategoriesContext does
  function DialogWithCategories({ onAdd }: { onAdd: (name: string) => Promise<Category> }) {
    const [categories, setCategories] = useState<Category[]>(CATEGORIES);
    return (
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={categories}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onAddCategory={async function (name) {
          const created = await onAdd(name);
          setCategories([...categories, created]);
          return created;
        }}
      />
    );
  }

  it("ends the category list with + Add category, then creates and selects the new one", async function () {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue({ id: 30, name: "Pets", is_default: false });
    vi.mocked(api.createTransaction).mockResolvedValue({ ...SAVED, id: 77 });
    render(<DialogWithCategories onAdd={onAdd} />);

    await user.click(screen.getByRole("button", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: "+ Add category" }));

    const nameBox = screen.getByRole("textbox", { name: "Category name" });
    expect(nameBox).toHaveFocus();
    await user.type(nameBox, "Pets{Enter}");

    expect(onAdd).toHaveBeenCalledWith("Pets");
    expect(screen.queryByRole("textbox", { name: "Category name" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /category/i })).toHaveTextContent("Pets");

    // Enter in the name box must not have saved the transaction
    expect(api.createTransaction).not.toHaveBeenCalled();

    await user.type(screen.getByRole("textbox", { name: "Amount" }), "350");
    await user.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(vi.mocked(api.createTransaction).mock.calls[0][0].category).toBe(30);
  });

  it("shows the backend's message when the name is taken", async function () {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockRejectedValue(new ApiError(409, "Category 'Groceries' already exists", {}));
    render(<DialogWithCategories onAdd={onAdd} />);

    await user.click(screen.getByRole("button", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: "+ Add category" }));
    await user.type(screen.getByRole("textbox", { name: "Category name" }), "Groceries");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Category 'Groceries' already exists")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Category name" })).toBeInTheDocument();
  });

  it("Escape in the name box closes only the name box", async function () {
    const user = userEvent.setup();
    render(<DialogWithCategories onAdd={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: "+ Add category" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("textbox", { name: "Category name" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Add transaction" })).toBeInTheDocument();
  });

  it("leaves out + Add category when the page doesn't offer it", async function () {
    const user = userEvent.setup();
    render(
      <TransactionDialog
        mode={{ kind: "add", preset: "expense" }}
        categories={CATEGORIES}
        timeZone="Asia/Kolkata"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: /category/i }));
    expect(screen.queryByRole("option", { name: "+ Add category" })).not.toBeInTheDocument();
  });
});
