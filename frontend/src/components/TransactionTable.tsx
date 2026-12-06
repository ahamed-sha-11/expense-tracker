// The list of transactions, used on Overview (short) and Transactions (with edit and delete).

import { I_OWE_CATEGORY_ID, INCOME, OWED_TO_ME_CATEGORY_ID } from "../api/types";
import type { Transaction } from "../api/types";
import { formatShortDateTime } from "../lib/dates";
import { formatMoney, toNumber } from "../lib/money";

interface TransactionTableProps {
  transactions: Transaction[];
  categoryNames: Map<number, string>;
  timeZone: string;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionTable({ transactions, categoryNames, timeZone, onEdit, onDelete }: TransactionTableProps) {
  const withActions = onEdit !== undefined && onDelete !== undefined;

  let tableClass = "figure";
  if (withActions) {
    tableClass = "table-full figure";
  }

  return (
    <div className="table-wrap">
      <table className={tableClass}>
        <thead>
          <tr>
            <th>Note</th>
            <th>Category</th>
            <th>Date</th>
            <th className="amount">Amount</th>
            {withActions && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {transactions.map(function (transaction) {
            const isIncome = transaction.transaction_type === INCOME;
            const sign = isIncome ? "+" : "−";
            const amount = formatMoney(toNumber(transaction.amount));
            const categoryName = categoryNames.get(transaction.category) ?? "Unknown";
            const note = transaction.note !== null && transaction.note !== "" ? transaction.note : categoryName;

            const isBetweenPeople =
              transaction.category === OWED_TO_ME_CATEGORY_ID || transaction.category === I_OWE_CATEGORY_ID;
            const chipClass = isBetweenPeople ? "chip money-between" : "chip";

            return (
              <tr key={transaction.id}>
                <td className="note">{note}</td>
                <td>
                  <span className={chipClass}>{categoryName}</span>
                </td>
                <td className="muted">{formatShortDateTime(transaction.transaction_date_time, timeZone)}</td>
                <td className={isIncome ? "amount in" : "amount"}>{sign + amount}</td>
                {withActions && (
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="small-button"
                        aria-label={"Edit " + note}
                        onClick={function () {
                          if (onEdit !== undefined) {
                            onEdit(transaction);
                          }
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="small-button"
                        aria-label={"Delete " + note}
                        onClick={function () {
                          if (onDelete !== undefined) {
                            onDelete(transaction);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
