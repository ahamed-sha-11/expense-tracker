// The add / edit transaction form, shown in a dialog.
// When editing, only the fields that actually changed are sent to the backend.

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../api/client";
import * as api from "../api/endpoints";
import { EXPENSE, INCOME } from "../api/types";
import type { Category } from "../api/types";
import { nowInZone } from "../lib/dates";
import { isValidAmount } from "../lib/money";
import { findChanges, startingValues, toNewTransaction } from "../lib/transactionForm";
import type { DialogMode, FormValues } from "../lib/transactionForm";
import { DatePicker } from "./DatePicker";
import { Dialog } from "./Dialog";
import { Picklist } from "./Picklist";
import type { PicklistAction, PicklistOption } from "./Picklist";
import { CategoryNameField } from "./CategoryNameField";

interface TransactionDialogProps {
  mode: DialogMode;
  categories: Category[];
  timeZone: string;
  onClose: () => void;
  onSaved: () => void;
  // Creates a category and returns it. When given, the category picklist ends with "+ Add category".
  onAddCategory?: (name: string) => Promise<Category>;
}

export function TransactionDialog({ mode, categories, timeZone, onClose, onSaved, onAddCategory }: TransactionDialogProps) {
  const categoryLabelId = useId();
  const dateLabelId = useId();
  const noteId = useId();
  const amountErrorId = useId();

  const [original] = useState<FormValues>(function () {
    return startingValues(mode, timeZone);
  });
  const [values, setValues] = useState<FormValues>(original);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [addingCategory, setAddingCategory] = useState(false);

  const today = nowInZone(timeZone);
  const isEdit = mode.kind === "edit";

  let saveLabel = "Save transaction";
  if (isEdit) {
    saveLabel = "Save changes";
  }
  if (saving) {
    saveLabel = "Saving…";
  }

  const categoryOptions: PicklistOption[] = categories.map(function (category) {
    return { value: String(category.id), label: category.name };
  });

  function update(changes: Partial<FormValues>) {
    setValues({ ...values, ...changes });
  }

  let addCategoryAction: PicklistAction | undefined = undefined;
  if (onAddCategory !== undefined) {
    addCategoryAction = {
      label: "+ Add category",
      onSelect: function () {
        setAddingCategory(true);
      },
    };
  }

  async function createAndSelectCategory(name: string) {
    if (onAddCategory === undefined) {
      return;
    }
    const created = await onAddCategory(name);
    // Use the latest form values: the user may have typed elsewhere meanwhile
    setValues(function (current) {
      return { ...current, categoryId: created.id };
    });
    setAddingCategory(false);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setFieldErrors({});

    if (!isValidAmount(values.amountText)) {
      setFieldErrors({ amount: "Enter an amount above zero, with up to 2 decimal places." });
      return;
    }

    setSaving(true);
    try {
      if (mode.kind === "edit") {
        const changes = findChanges(original, values);
        if (Object.keys(changes).length > 0) {
          await api.updateTransaction(mode.transaction.id, changes);
        }
      } else {
        await api.createTransaction(toNewTransaction(values));
      }
      onSaved();
    } catch (problem) {
      setSaving(false);
      if (problem instanceof ApiError) {
        setMessage(problem.message);
        setFieldErrors(problem.fieldErrors);
      } else {
        setMessage("The transaction wasn't saved. Try again.");
      }
    }
  }

  return (
    <Dialog title={isEdit ? "Edit transaction" : "Add transaction"} onClose={onClose}>
      <form className="panel-body" onSubmit={handleSubmit} noValidate>
        <div className="type-toggle" role="group" aria-label="Transaction type">
          <button
            type="button"
            aria-pressed={values.type === EXPENSE}
            onClick={function () {
              update({ type: EXPENSE });
            }}
          >
            Expense
          </button>
          <button
            type="button"
            aria-pressed={values.type === INCOME}
            onClick={function () {
              update({ type: INCOME });
            }}
          >
            Income
          </button>
        </div>

        <div className={fieldErrors.amount !== undefined ? "amount-input has-error" : "amount-input"}>
          <span aria-hidden="true">₹</span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Amount"
            aria-invalid={fieldErrors.amount !== undefined}
            aria-describedby={fieldErrors.amount !== undefined ? amountErrorId : undefined}
            value={values.amountText}
            onChange={function (event) {
              update({ amountText: event.target.value });
            }}
          />
        </div>
        {fieldErrors.amount !== undefined && (
          <p className="field-error" id={amountErrorId}>
            {fieldErrors.amount}
          </p>
        )}

        <div className="field-pair">
          <div className="field">
            <span className="field-label" id={categoryLabelId}>
              Category
            </span>
            <Picklist
              labelId={categoryLabelId}
              options={categoryOptions}
              value={String(values.categoryId)}
              searchable={categoryOptions.length > 10}
              action={addCategoryAction}
              onChange={function (value) {
                update({ categoryId: Number(value) });
              }}
            />
            {fieldErrors.category !== undefined && <p className="field-error">{fieldErrors.category}</p>}
          </div>
          <div className="field">
            <span className="field-label" id={dateLabelId}>
              Date and time
            </span>
            <DatePicker
              labelId={dateLabelId}
              mode="datetime"
              align="right"
              value={values.dateTime}
              today={today}
              onChange={function (value) {
                update({ dateTime: value });
              }}
            />
            {fieldErrors.transaction_date_time !== undefined && (
              <p className="field-error">{fieldErrors.transaction_date_time}</p>
            )}
          </div>
        </div>

        {addingCategory && (
          <div className="field new-category">
            <span className="field-label">New category</span>
            <CategoryNameField
              label="Category name"
              saveLabel="Add"
              autoFocus={true}
              onSave={createAndSelectCategory}
              onCancel={function () {
                setAddingCategory(false);
              }}
            />
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor={noteId}>
            Note
          </label>
          <input
            id={noteId}
            type="text"
            maxLength={80}
            placeholder="What was it for?"
            value={values.note}
            onChange={function (event) {
              update({ note: event.target.value });
            }}
          />
          {fieldErrors.note !== undefined && <p className="field-error">{fieldErrors.note}</p>}
        </div>

        {message !== null && (
          <p className="form-error" role="alert">
            {message}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" className="button-quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button-primary" disabled={saving}>
            {saveLabel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
