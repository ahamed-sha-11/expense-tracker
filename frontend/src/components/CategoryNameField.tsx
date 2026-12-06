// A one-line box for typing a category name, with a save and an optional cancel button.
// Used to add a category from the transaction dialog, and to add or rename one in Settings.
// It is not a <form>, so it can sit inside another form: Enter saves it without submitting the outer form.

import { useId, useState } from "react";
import type { KeyboardEvent } from "react";

export const MAX_CATEGORY_NAME = 80;

interface CategoryNameFieldProps {
  label: string;
  saveLabel: string;
  initialName?: string;
  autoFocus?: boolean;
  onSave: (name: string) => Promise<void>;
  onCancel?: () => void;
}

export function CategoryNameField({ label, saveLabel, initialName = "", autoFocus = false, onSave, onCancel }: CategoryNameFieldProps) {
  const inputId = useId();
  const errorId = useId();

  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function save() {
    const trimmed = name.trim();
    if (trimmed === "") {
      setProblem("Type a name for the category.");
      return;
    }

    setSaving(true);
    setProblem(null);
    try {
      await onSave(trimmed);
      setSaving(false);
      setName("");
    } catch (error) {
      setSaving(false);
      if (error instanceof Error) {
        setProblem(error.message);
      } else {
        setProblem("The category wasn't saved. Try again.");
      }
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      // Save this box only, never the form around it
      event.preventDefault();
      save();
    } else if (event.key === "Escape" && onCancel !== undefined) {
      // Close this box only, never the dialog around it
      event.preventDefault();
      event.stopPropagation();
      onCancel();
    }
  }

  return (
    <div className="category-name-field">
      <label className="visually-hidden" htmlFor={inputId}>
        {label}
      </label>
      <div className="category-name-row">
        <input
          id={inputId}
          type="text"
          maxLength={MAX_CATEGORY_NAME}
          placeholder={label}
          autoFocus={autoFocus}
          aria-invalid={problem !== null}
          aria-describedby={problem !== null ? errorId : undefined}
          value={name}
          onKeyDown={handleKeyDown}
          onChange={function (event) {
            setName(event.target.value);
          }}
        />
        <button type="button" className="button-primary small" onClick={save} disabled={saving}>
          {saving ? "Saving…" : saveLabel}
        </button>
        {onCancel !== undefined && (
          <button type="button" className="button-quiet small" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      {problem !== null && (
        <p className="field-error" id={errorId}>
          {problem}
        </p>
      )}
    </div>
  );
}
