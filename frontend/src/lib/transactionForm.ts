// The logic behind the add / edit transaction form, kept apart from the dialog so it can be tested.

import { EXPENSE, INCOME, MISCELLANEOUS_CATEGORY_ID, OWED_TO_ME_CATEGORY_ID } from "../api/types";
import type { NewTransaction, Transaction, TransactionChanges, TransactionType } from "../api/types";
import { nowInZone, partsInZone, toApiDateTime } from "./dates";
import type { DateTimeParts } from "./dates";

export type AddPreset = "expense" | "income" | "lent";

export type DialogMode =
  | { kind: "add"; preset: AddPreset }
  | { kind: "edit"; transaction: Transaction };

export interface FormValues {
  type: TransactionType;
  amountText: string;
  categoryId: number;
  dateTime: DateTimeParts;
  note: string;
}

// What the form shows when it opens: the transaction being edited, or sensible defaults for a new one
export function startingValues(mode: DialogMode, timeZone: string): FormValues {
  if (mode.kind === "edit") {
    const transaction = mode.transaction;
    return {
      type: transaction.transaction_type,
      amountText: String(Number(transaction.amount)),
      categoryId: transaction.category,
      dateTime: partsInZone(new Date(transaction.transaction_date_time), timeZone),
      note: transaction.note ?? "",
    };
  }

  let type: TransactionType = EXPENSE;
  if (mode.preset === "income") {
    type = INCOME;
  }

  let categoryId = MISCELLANEOUS_CATEGORY_ID;
  if (mode.preset === "lent") {
    categoryId = OWED_TO_ME_CATEGORY_ID;
  }

  return {
    type: type,
    amountText: "",
    categoryId: categoryId,
    dateTime: nowInZone(timeZone),
    note: "",
  };
}

export function noteOrNull(note: string): string | null {
  const trimmed = note.trim();
  if (trimmed === "") {
    return null;
  }
  return trimmed;
}

export function toNewTransaction(values: FormValues): NewTransaction {
  return {
    amount: values.amountText.trim(),
    transaction_type: values.type,
    category: values.categoryId,
    note: noteOrNull(values.note),
    transaction_date_time: toApiDateTime(values.dateTime),
  };
}

// Compares the form with the original transaction and keeps only what changed
export function findChanges(original: FormValues, current: FormValues): TransactionChanges {
  const changes: TransactionChanges = {};

  if (Number(current.amountText) !== Number(original.amountText)) {
    changes.amount = current.amountText.trim();
  }
  if (current.type !== original.type) {
    changes.transaction_type = current.type;
  }
  if (current.categoryId !== original.categoryId) {
    changes.category = current.categoryId;
  }
  if (noteOrNull(current.note) !== noteOrNull(original.note)) {
    changes.note = noteOrNull(current.note);
  }
  if (toApiDateTime(current.dateTime) !== toApiDateTime(original.dateTime)) {
    changes.transaction_date_time = toApiDateTime(current.dateTime);
  }

  return changes;
}
