// Shapes of the JSON the FastAPI backend sends and receives.
// Decimal fields arrive as strings (for example "640.00"), so they are typed as string here.

export const INCOME = 1;
export const EXPENSE = 2;
export type TransactionType = typeof INCOME | typeof EXPENSE;

export const MISCELLANEOUS_CATEGORY_ID = -1;
export const OWED_TO_ME_CATEGORY_ID = -2;
export const I_OWE_CATEGORY_ID = -3;

export interface User {
  username: string;
  email: string;
  timezone: string;
}

export interface NewUser {
  email: string;
  username: string;
  password: string;
  timezone: string;
}

export interface Category {
  id: number;
  name: string;
  is_default: boolean;
}

export interface Transaction {
  id: number;
  amount: string;
  transaction_type: TransactionType;
  category: number;
  note: string | null;
  transaction_date_time: string;
}

export interface NewTransaction {
  amount: string;
  transaction_type: TransactionType;
  category: number;
  note: string | null;
  transaction_date_time: string;
}

// Every field is optional: only the ones sent are changed
export type TransactionChanges = Partial<NewTransaction>;

export interface TransactionPage {
  items: Transaction[];
  total: number;
  page: number;
  size: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface TransactionFilters {
  page: number;
  size: number;
  transactionType: TransactionType | null;
  category: number | null;
  startDate: string | null; // "2026-11-01"
  endDate: string | null;
}

export interface DayTotal {
  day: number;
  spent: string;
  earned: string;
}

export interface CategoryTotal {
  category: number;
  spent: string;
}

export interface MonthlyReport {
  year: number;
  month: number;
  earned: string;
  spent: string;
  left: string;
  days: DayTotal[];
  categories: CategoryTotal[];
  owed_to_me: string;
  i_owe: string;
}

// ---------- Assistant (LLM) ----------

export interface LlmCredentials {
  id: number;
  masked_key: string;
  model: string;
  is_active: boolean;
}

export interface NewLlmCredentials {
  api_key: string;
  model: string;
}

// Send only what changes
export interface LlmCredentialChanges {
  api_key?: string;
  model?: string;
  is_active?: boolean;
}

export interface ChatReply {
  message: string;
}

// From GET /transactions/month-comparison. Differences are month_two minus month_one,
// and the backend always puts the earlier month in month_one. Percentages are null when a month had no income.
export interface MonthComparison {
  year: number;
  month_one: number;
  month_two: number;
  month_one_income: string;
  month_two_income: string;
  income_difference: string;
  month_one_expense: string;
  month_two_expense: string;
  expense_difference: string;
  month_one_spend_percentage: number | null;
  month_two_spend_percentage: number | null;
  spend_percentage_difference: number | null;
  month_one_savings_percentage: number | null;
  month_two_savings_percentage: number | null;
  savings_percentage_difference: number | null;
}
