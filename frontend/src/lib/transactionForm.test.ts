import { describe, expect, it } from "vitest";
import { EXPENSE, INCOME, MISCELLANEOUS_CATEGORY_ID, OWED_TO_ME_CATEGORY_ID } from "../api/types";
import type { Transaction } from "../api/types";
import { findChanges, startingValues, toNewTransaction } from "./transactionForm";

const saved: Transaction = {
  id: 12,
  amount: "640.00",
  transaction_type: EXPENSE,
  category: 4,
  note: "Weekly vegetables",
  transaction_date_time: "2026-11-30T14:00:00Z", // 7:30 pm in India
};

describe("startingValues", function () {
  it("fills the form from the transaction being edited, in the user's timezone", function () {
    const values = startingValues({ kind: "edit", transaction: saved }, "Asia/Kolkata");
    expect(values.amountText).toBe("640");
    expect(values.categoryId).toBe(4);
    expect(values.note).toBe("Weekly vegetables");
    expect(values.dateTime).toEqual({ year: 2026, month: 11, day: 30, hour: 19, minute: 30 });
  });

  it("presets income, expense and money lent", function () {
    expect(startingValues({ kind: "add", preset: "income" }, "UTC").type).toBe(INCOME);
    expect(startingValues({ kind: "add", preset: "expense" }, "UTC").categoryId).toBe(MISCELLANEOUS_CATEGORY_ID);

    const lent = startingValues({ kind: "add", preset: "lent" }, "UTC");
    expect(lent.type).toBe(EXPENSE);
    expect(lent.categoryId).toBe(OWED_TO_ME_CATEGORY_ID);
  });
});

describe("findChanges", function () {
  const original = startingValues({ kind: "edit", transaction: saved }, "Asia/Kolkata");

  it("sends nothing when nothing changed", function () {
    expect(findChanges(original, { ...original })).toEqual({});
  });

  it("treats 640 and 640.00 as the same amount", function () {
    expect(findChanges(original, { ...original, amountText: "640.00" })).toEqual({});
  });

  it("sends only the fields that changed", function () {
    const edited = { ...original, amountText: "700", note: "Vegetables and fruit" };
    expect(findChanges(original, edited)).toEqual({ amount: "700", note: "Vegetables and fruit" });
  });

  it("sends a cleared note as null", function () {
    expect(findChanges(original, { ...original, note: "   " })).toEqual({ note: null });
  });

  it("sends a changed time as a time without timezone", function () {
    const edited = { ...original, dateTime: { ...original.dateTime, hour: 8, minute: 0 } };
    expect(findChanges(original, edited)).toEqual({ transaction_date_time: "2026-11-30T08:00:00" });
  });
});

describe("toNewTransaction", function () {
  it("builds the body for creating a transaction", function () {
    const body = toNewTransaction({
      type: INCOME,
      amountText: " 4500 ",
      categoryId: -1,
      dateTime: { year: 2026, month: 11, day: 28, hour: 16, minute: 0 },
      note: "",
    });
    expect(body).toEqual({
      amount: "4500",
      transaction_type: INCOME,
      category: -1,
      note: null,
      transaction_date_time: "2026-11-28T16:00:00",
    });
  });
});
