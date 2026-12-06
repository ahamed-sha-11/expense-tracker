// Settings panel for categories: add your own, rename or delete them.
// The built-in ones (Miscellaneous, Owed to me, I owe) are listed but can't be changed.

import { useState } from "react";
import type { Category } from "../api/types";
import { useCategories } from "../data/CategoriesContext";
import { CategoryNameField } from "./CategoryNameField";
import { ConfirmDialog } from "./ConfirmDialog";
import { Panel } from "./Panel";

export function CategoriesPanel() {
  const { categories, loading, error, addCategory, renameCategory, deleteCategory } = useCategories();

  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const yours = categories.filter(function (category) {
    return !category.is_default;
  });
  const builtIn = categories.filter(function (category) {
    return category.is_default;
  });

  let countText = yours.length + " of yours";
  if (yours.length === 1) {
    countText = "1 of yours";
  }

  async function handleAdd(name: string) {
    const created = await addCategory(name);
    setStatus("Added “" + created.name + "”.");
  }

  async function handleRename(id: number, name: string) {
    const renamed = await renameCategory(id, name);
    setRenamingId(null);
    setStatus("Renamed to “" + renamed.name + "”.");
  }

  async function handleDelete() {
    if (deleting === null) {
      return;
    }
    const name = deleting.name;
    await deleteCategory(deleting.id);
    setDeleting(null);
    setStatus("Deleted “" + name + "”.");
  }

  return (
    <Panel title="Categories" className="wide-panel" aside={<span className="panel-hint figure">{countText}</span>}>
      <div className="panel-body">
        <p className="panel-hint">Categories group your transactions in lists and charts.</p>

        <div className="field">
          <span className="field-label">Add a category</span>
          <CategoryNameField label="New category name" saveLabel="Add category" onSave={handleAdd} />
        </div>

        {status !== null && (
          <p className="notice-text" role="status">
            {status}
          </p>
        )}

        {loading && <p className="loading">Loading categories…</p>}
        {error !== null && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {!loading && error === null && (
          <div className="category-columns">
            <section aria-label="Your categories">
              <h3 className="category-heading">Yours</h3>
              {yours.length === 0 && <p className="panel-hint">You haven't added any yet.</p>}
              <ul className="category-list">
                {yours.map(function (category) {
                  if (renamingId === category.id) {
                    return (
                      <li key={category.id} className="category-row editing">
                        <CategoryNameField
                          label={"New name for " + category.name}
                          saveLabel="Save"
                          initialName={category.name}
                          autoFocus={true}
                          onSave={function (name) {
                            return handleRename(category.id, name);
                          }}
                          onCancel={function () {
                            setRenamingId(null);
                          }}
                        />
                      </li>
                    );
                  }
                  return (
                    <li key={category.id} className="category-row">
                      <span className="chip">{category.name}</span>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="small-button"
                          aria-label={"Rename " + category.name}
                          onClick={function () {
                            setStatus(null);
                            setRenamingId(category.id);
                          }}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          className="small-button"
                          aria-label={"Delete " + category.name}
                          onClick={function () {
                            setStatus(null);
                            setDeleting(category);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-label="Built-in categories">
              <h3 className="category-heading">Built in</h3>
              <p className="panel-hint">Always there, and can't be renamed or deleted.</p>
              <ul className="category-list">
                {builtIn.map(function (category) {
                  return (
                    <li key={category.id} className="category-row">
                      <span className="chip money-between">{category.name}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}
      </div>

      {deleting !== null && (
        <ConfirmDialog
          title="Delete category"
          message={"Delete “" + deleting.name + "”? This can't be undone."}
          confirmLabel="Delete"
          workingLabel="Deleting…"
          onConfirm={handleDelete}
          onClose={function () {
            setDeleting(null);
          }}
        />
      )}
    </Panel>
  );
}
