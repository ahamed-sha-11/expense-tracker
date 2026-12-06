// Transactions: every transaction, with filters, paging, edit and delete.

import { useEffect, useId, useState } from "react";
import * as api from "../api/endpoints";
import { EXPENSE, INCOME } from "../api/types";
import type { Transaction, TransactionPage, TransactionType } from "../api/types";
import { useUser } from "../auth/AuthContext";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DatePicker } from "../components/DatePicker";
import { Panel } from "../components/Panel";
import { Picklist } from "../components/Picklist";
import type { PicklistOption } from "../components/Picklist";
import { TransactionDialog } from "../components/TransactionDialog";
import type { DialogMode } from "../lib/transactionForm";
import { TransactionTable } from "../components/TransactionTable";
import { useCategories } from "../data/CategoriesContext";
import { daysInMonth, nowInZone, toApiDate } from "../lib/dates";
import type { DateParts, DateTimeParts } from "../lib/dates";

const PAGE_SIZE = 20;
const ALL = "all";

interface Filters {
  type: string;     // "all", "1" or "2"
  category: string; // "all" or a category id
  start: DateParts;
  end: DateParts;
}

function currentMonthFilters(timeZone: string): Filters {
  const now = nowInZone(timeZone);
  return {
    type: ALL,
    category: ALL,
    start: { year: now.year, month: now.month, day: 1 },
    end: { year: now.year, month: now.month, day: daysInMonth(now.year, now.month) },
  };
}

function withMidnight(parts: DateParts): DateTimeParts {
  return { ...parts, hour: 0, minute: 0 };
}

const TYPE_OPTIONS: PicklistOption[] = [
  { value: ALL, label: "All types" },
  { value: String(INCOME), label: "Income" },
  { value: String(EXPENSE), label: "Expense" },
];

export function TransactionsPage() {
  const user = useUser();
  const { categories, categoryNames, addCategory } = useCategories();

  const typeLabelId = useId();
  const categoryLabelId = useId();
  const fromLabelId = useId();
  const toLabelId = useId();

  const [filters, setFilters] = useState<Filters>(function () {
    return currentMonthFilters(user.timezone);
  });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<TransactionPage | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [dialogMode, setDialogMode] = useState<DialogMode | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const today = nowInZone(user.timezone);

  useEffect(
    function () {
      let cancelled = false;

      let transactionType: TransactionType | null = null;
      if (filters.type !== ALL) {
        transactionType = Number(filters.type) as TransactionType;
      }
      let category: number | null = null;
      if (filters.category !== ALL) {
        category = Number(filters.category);
      }

      api
        .getTransactions({
          page: page,
          size: PAGE_SIZE,
          transactionType: transactionType,
          category: category,
          startDate: toApiDate(filters.start),
          endDate: toApiDate(filters.end),
        })
        .then(function (loaded) {
          if (!cancelled) {
            setProblem(null);
            setResult(loaded);
          }
        })
        .catch(function (error: Error) {
          if (!cancelled) {
            setResult(null);
            setProblem(error.message);
          }
        });

      return function () {
        cancelled = true;
      };
    },
    [filters, page, reloadCount],
  );

  function changeFilters(changes: Partial<Filters>) {
    setFilters({ ...filters, ...changes });
    setPage(1);
  }

  function clearFilters() {
    setFilters(currentMonthFilters(user.timezone));
    setPage(1);
  }

  function handleSaved() {
    setDialogMode(null);
    setReloadCount(reloadCount + 1);
  }

  async function confirmDelete() {
    if (deleting === null) {
      return;
    }
    await api.deleteTransaction(deleting.id);
    setDeleting(null);

    // If that was the only row on a later page, step back a page
    if (result !== null && result.items.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      setReloadCount(reloadCount + 1);
    }
  }

  const categoryOptions: PicklistOption[] = [{ value: ALL, label: "All categories" }];
  for (const category of categories) {
    categoryOptions.push({ value: String(category.id), label: category.name });
  }

  let countText = "";
  let rangeText = "";
  if (result !== null) {
    countText = result.total === 1 ? "1 transaction" : result.total + " transactions";
    const first = (result.page - 1) * result.size + 1;
    const last = first + result.items.length - 1;
    rangeText = "Showing " + first + "–" + last + " of " + result.total;
  }

  let deletingName = "";
  if (deleting !== null) {
    deletingName = deleting.note ?? categoryNames.get(deleting.category) ?? "this transaction";
  }

  return (
    <section aria-label="Transactions">
      <div className="page-head">
        <h1 className="page-title">Transactions</h1>
        <button
          type="button"
          className="button-primary"
          onClick={function () {
            setDialogMode({ kind: "add", preset: "expense" });
          }}
        >
          + Add transaction
        </button>
      </div>

      <section className="panel spaced" aria-label="Filters">
        <div className="filters">
          <div className="field">
            <span className="field-label" id={typeLabelId}>
              Type
            </span>
            <Picklist
              labelId={typeLabelId}
              options={TYPE_OPTIONS}
              value={filters.type}
              onChange={function (value) {
                changeFilters({ type: value });
              }}
            />
          </div>
          <div className="field">
            <span className="field-label" id={categoryLabelId}>
              Category
            </span>
            <Picklist
              labelId={categoryLabelId}
              options={categoryOptions}
              value={filters.category}
              searchable={categoryOptions.length > 10}
              onChange={function (value) {
                changeFilters({ category: value });
              }}
            />
          </div>
          <div className="field">
            <span className="field-label" id={fromLabelId}>
              From
            </span>
            <DatePicker
              labelId={fromLabelId}
              mode="date"
              value={withMidnight(filters.start)}
              today={today}
              onChange={function (value) {
                changeFilters({ start: value });
              }}
            />
          </div>
          <div className="field">
            <span className="field-label" id={toLabelId}>
              To
            </span>
            <DatePicker
              labelId={toLabelId}
              mode="date"
              value={withMidnight(filters.end)}
              today={today}
              onChange={function (value) {
                changeFilters({ end: value });
              }}
            />
          </div>
          <button type="button" className="button-quiet" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </section>

      <Panel title="Results" aside={<span className="panel-hint figure">{countText}</span>}>
        {problem !== null && (
          <p className="empty-state" role="alert">
            {problem}
          </p>
        )}

        {result === null && problem === null && <p className="loading">Loading transactions…</p>}

        {result !== null && result.items.length === 0 && (
          <div className="empty-state">
            <p>No transactions match these filters.</p>
            <button type="button" className="button-quiet" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        )}

        {result !== null && result.items.length > 0 && (
          <>
            <TransactionTable
              transactions={result.items}
              categoryNames={categoryNames}
              timeZone={user.timezone}
              onEdit={function (transaction) {
                setDialogMode({ kind: "edit", transaction: transaction });
              }}
              onDelete={function (transaction) {
                setDeleting(transaction);
              }}
            />
            <div className="pager figure">
              <span>{rangeText}</span>
              <div className="pager-buttons">
                <button
                  type="button"
                  className="button-quiet"
                  disabled={!result.has_previous}
                  onClick={function () {
                    setPage(page - 1);
                  }}
                >
                  Previous page
                </button>
                <button
                  type="button"
                  className="button-quiet"
                  disabled={!result.has_next}
                  onClick={function () {
                    setPage(page + 1);
                  }}
                >
                  Next page
                </button>
              </div>
            </div>
          </>
        )}
      </Panel>

      {dialogMode !== null && (
        <TransactionDialog
          mode={dialogMode}
          categories={categories}
          timeZone={user.timezone}
          onAddCategory={addCategory}
          onClose={function () {
            setDialogMode(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {deleting !== null && (
        <ConfirmDialog
          title="Delete transaction"
          message={"Delete “" + deletingName + "”? This can't be undone."}
          confirmLabel="Delete"
          workingLabel="Deleting…"
          onConfirm={confirmDelete}
          onClose={function () {
            setDeleting(null);
          }}
        />
      )}
    </section>
  );
}
