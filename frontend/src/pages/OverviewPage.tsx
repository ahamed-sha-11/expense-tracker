// Overview: the month at a glance, recent transactions, quick actions and the monthly charts.

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as api from "../api/endpoints";
import type { MonthComparison, MonthlyReport, Transaction } from "../api/types";
import { useUser } from "../auth/AuthContext";
import { BarChart } from "../components/BarChart";
import {
  ArrowInIcon,
  ArrowOutIcon,
  ArrowUpIcon,
  ChatIcon,
  LendIcon,
  PersonInIcon,
  PersonOutIcon,
  PlusIcon,
  WalletIcon,
} from "../components/Icons";
import { Panel } from "../components/Panel";
import { TransactionDialog } from "../components/TransactionDialog";
import type { AddPreset } from "../lib/transactionForm";
import { TransactionTable } from "../components/TransactionTable";
import { useCategories } from "../data/CategoriesContext";
import {
  daysInMonth,
  EARLIEST_REPORT_MONTH,
  isSameMonth,
  MONTH_NAMES,
  monthLabel,
  nextMonth,
  nowInZone,
  previousMonth,
  toApiDate,
} from "../lib/dates";
import type { YearMonth } from "../lib/dates";
import { formatMoney, percentKept, toNumber } from "../lib/money";
import { categoryTotals, describeDifference, weekTotals } from "../lib/report";

interface OverviewData {
  report: MonthlyReport;
  // null for January: the backend only compares months within one year
  comparison: MonthComparison | null;
  recent: Transaction[];
}

const RECENT_COUNT = 7;

export function OverviewPage() {
  const user = useUser();
  const navigate = useNavigate();
  const { categories, categoryNames, addCategory } = useCategories();

  const now = nowInZone(user.timezone);
  const thisMonth: YearMonth = { year: now.year, month: now.month };

  const [shownMonth, setShownMonth] = useState<YearMonth>(thisMonth);
  const [data, setData] = useState<OverviewData | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [addPreset, setAddPreset] = useState<AddPreset | null>(null);

  useEffect(
    function () {
      let cancelled = false;
      const firstDay = toApiDate({ year: shownMonth.year, month: shownMonth.month, day: 1 });
      const lastDay = toApiDate({
        year: shownMonth.year,
        month: shownMonth.month,
        day: daysInMonth(shownMonth.year, shownMonth.month),
      });

      // Compare with the month before, using the backend's comparison. It only works within one year,
      // so January (whose previous month is last December) has no comparison.
      let comparisonRequest: Promise<MonthComparison | null> = Promise.resolve(null);
      if (shownMonth.month > 1) {
        comparisonRequest = api.getMonthComparison(shownMonth.year, shownMonth.month - 1, shownMonth.month);
      }

      Promise.all([
        api.getMonthlyReport(shownMonth.year, shownMonth.month),
        comparisonRequest,
        api.getTransactions({
          page: 1,
          size: RECENT_COUNT,
          transactionType: null,
          category: null,
          startDate: firstDay,
          endDate: lastDay,
        }),
      ])
        .then(function (results) {
          if (cancelled) {
            return;
          }
          setProblem(null);
          setData({ report: results[0], comparison: results[1], recent: results[2].items });
        })
        .catch(function (error: Error) {
          if (!cancelled) {
            setProblem(error.message);
          }
        });

      return function () {
        cancelled = true;
      };
    },
    [shownMonth, reloadCount],
  );

  const isThisMonth = isSameMonth(shownMonth, thisMonth);
  const shownMonthName = MONTH_NAMES[shownMonth.month - 1];
  const earlierMonthName = MONTH_NAMES[previousMonth(shownMonth).month - 1];

  function handleSaved() {
    setAddPreset(null);
    setReloadCount(reloadCount + 1);
  }

  return (
    <section aria-label="Overview">
      <div className="page-head">
        <div className="month-switch">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous month"
            disabled={isSameMonth(shownMonth, EARLIEST_REPORT_MONTH)}
            onClick={function () {
              setShownMonth(previousMonth(shownMonth));
            }}
          >
            ‹
          </button>
          <h1 className="page-title">{monthLabel(shownMonth)}</h1>
          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            disabled={isThisMonth}
            onClick={function () {
              setShownMonth(nextMonth(shownMonth));
            }}
          >
            ›
          </button>
        </div>
        <button
          type="button"
          className="button-primary"
          onClick={function () {
            setAddPreset("expense");
          }}
        >
          + Add transaction
        </button>
      </div>

      {problem !== null && (
        <div className="notice" role="alert">
          <span>Couldn't load this month. {problem}</span>
          <button
            type="button"
            className="button-quiet"
            onClick={function () {
              setReloadCount(reloadCount + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}

      {data === null && problem === null && <p className="loading">Loading {monthLabel(shownMonth)}…</p>}

      {data !== null && (
        <>
          <div className="row row-top">
            <MonthSummary
              data={data}
              title={isThisMonth ? "This month" : shownMonthName}
              earlierMonthName={earlierMonthName}
            />

            <Panel
              title="Recent transactions"
              aside={
                <Link className="link-button" to="/transactions">
                  See all
                </Link>
              }
            >
              {data.recent.length === 0 ? (
                <p className="empty-state">
                  Nothing recorded in {shownMonthName} yet. Use Add transaction to record your first one.
                </p>
              ) : (
                <TransactionTable transactions={data.recent} categoryNames={categoryNames} timeZone={user.timezone} />
              )}
            </Panel>
          </div>

          <Panel title="Quick actions" className="spaced">
            <div className="actions">
              <button
                type="button"
                className="action action-out"
                onClick={function () {
                  setAddPreset("expense");
                }}
              >
                <span className="action-icon">
                  <PlusIcon />
                </span>
                Add expense
              </button>
              <button
                type="button"
                className="action action-in"
                onClick={function () {
                  setAddPreset("income");
                }}
              >
                <span className="action-icon">
                  <ArrowUpIcon />
                </span>
                Add income
              </button>
              <button
                type="button"
                className="action action-lent"
                onClick={function () {
                  setAddPreset("lent");
                }}
              >
                <span className="action-icon">
                  <LendIcon />
                </span>
                Record money lent
              </button>
              <button
                type="button"
                className="action action-ask"
                onClick={function () {
                  navigate("/llm");
                }}
              >
                <span className="action-icon">
                  <ChatIcon />
                </span>
                Ask the assistant
              </button>
            </div>
          </Panel>

          <Panel title="Monthly report" aside={<span className="panel-hint">{monthLabel(shownMonth)}</span>}>
            <div className="charts">
              <div className="chart-block">
                <h3>Spending by category</h3>
                <div className="chart-well">
                  <BarChart
                    items={categoryTotals(data.report.categories, categories)}
                    tone="categories"
                    emptyText={"No spending in " + shownMonthName + " yet."}
                  />
                </div>
              </div>
              <div className="chart-block">
                <h3>Spending week by week</h3>
                <div className="chart-well">
                  <BarChart
                    items={weekTotals(data.report.days, shownMonth.year, shownMonth.month)}
                    tone="spending"
                    emptyText={"No spending in " + shownMonthName + " yet."}
                  />
                </div>
              </div>
            </div>
          </Panel>
        </>
      )}

      {addPreset !== null && (
        <TransactionDialog
          mode={{ kind: "add", preset: addPreset }}
          categories={categories}
          timeZone={user.timezone}
          onAddCategory={addCategory}
          onClose={function () {
            setAddPreset(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}

interface MonthSummaryProps {
  data: OverviewData;
  title: string;
  earlierMonthName: string;
}

function MonthSummary({ data, title, earlierMonthName }: MonthSummaryProps) {
  const earned = toNumber(data.report.earned);
  const spent = toNumber(data.report.spent);
  const left = toNumber(data.report.left);
  const comparison = data.comparison;

  // The backend's savings percentage when there's a comparison; otherwise the same formula here
  let kept = percentKept(earned, spent);
  if (comparison !== null && comparison.month_two_savings_percentage !== null) {
    kept = Math.round(comparison.month_two_savings_percentage * 10) / 10;
  }
  let keptText = "No income recorded yet";
  if (kept !== null) {
    keptText = "You kept " + kept + "% of what came in";
  }

  let earnedChange = "No comparison with last December";
  let spentChange = "No comparison with last December";
  let panelHint = "Comparisons stay within one year";
  if (comparison !== null) {
    earnedChange = describeDifference(toNumber(comparison.income_difference), earlierMonthName, formatMoney);
    spentChange = describeDifference(toNumber(comparison.expense_difference), earlierMonthName, formatMoney);
    panelHint = "Compared with " + earlierMonthName;
  }

  return (
    <Panel title={title} aside={<span className="panel-hint">{panelHint}</span>}>
      <ul className="stat-list figure">
        <li className="stat">
          <ArrowInIcon className="icon-in" />
          <span className="stat-label">
            Earned
            <small>{earnedChange}</small>
          </span>
          <span className="stat-value">{formatMoney(earned)}</span>
        </li>
        <li className="stat">
          <ArrowOutIcon className="icon-out" />
          <span className="stat-label">
            Spent
            <small>{spentChange}</small>
          </span>
          <span className="stat-value">{formatMoney(spent)}</span>
        </li>
        <li className="stat">
          <PersonInIcon className="icon-neutral" />
          <span className="stat-label">
            Owed to you
            <small>Not paid back yet</small>
          </span>
          <span className="stat-value">{formatMoney(toNumber(data.report.owed_to_me))}</span>
        </li>
        <li className="stat">
          <PersonOutIcon className="icon-neutral" />
          <span className="stat-label">
            You owe
            <small>Still to pay back</small>
          </span>
          <span className="stat-value">{formatMoney(toNumber(data.report.i_owe))}</span>
        </li>
        <li className="stat stat-left">
          <WalletIcon className="icon-in" />
          <span className="stat-label">
            Left
            <small>{keptText}</small>
          </span>
          <span className={left < 0 ? "stat-value negative" : "stat-value"}>{formatMoney(left)}</span>
        </li>
      </ul>
    </Panel>
  );
}
