// One function per backend endpoint the frontend uses.

import { request } from "./client";
import type {
  Category,
  ChatReply,
  LlmCredentialChanges,
  LlmCredentials,
  NewLlmCredentials,
  MonthlyReport,
  MonthComparison,
  NewTransaction,
  NewUser,
  Transaction,
  TransactionChanges,
  TransactionFilters,
  TransactionPage,
  User,
} from "./types";

interface LoginResponse {
  access_token: string;
  token_type: string;
}

// ---------- Users ----------

export async function login(email: string, password: string): Promise<string> {
  // The login endpoint expects a form, not JSON. The backend reads the email from "username".
  const form = new URLSearchParams();
  form.set("username", email);
  form.set("password", password);

  const response = await request<LoginResponse>("/users/login", { method: "POST", form: form });
  return response.access_token;
}

export function register(data: NewUser): Promise<User> {
  return request<User>("/users/", { method: "POST", json: data });
}

export function getMe(): Promise<User> {
  return request<User>("/users/me");
}

export function logout(): Promise<void> {
  return request<void>("/users/logout", { method: "POST" });
}

// ---------- Categories ----------

// The backend returns at most 100 categories per page, so keep asking until a page comes back short
const CATEGORY_PAGE_SIZE = 100;

export async function getCategories(): Promise<Category[]> {
  const all: Category[] = [];
  let page = 1;

  while (true) {
    const batch = await request<Category[]>("/categories/", { query: { page: page, size: CATEGORY_PAGE_SIZE } });
    for (const category of batch) {
      all.push(category);
    }
    if (batch.length < CATEGORY_PAGE_SIZE) {
      return all;
    }
    page = page + 1;
  }
}

export function createCategory(name: string): Promise<Category> {
  return request<Category>("/categories/", { method: "POST", json: { name: name } });
}

export function renameCategory(id: number, name: string): Promise<Category> {
  return request<Category>("/categories/" + id, { method: "PATCH", json: { name: name } });
}

export function deleteCategory(id: number): Promise<void> {
  return request<void>("/categories/" + id, { method: "DELETE" });
}

// ---------- Transactions ----------

export function getTransactions(filters: TransactionFilters): Promise<TransactionPage> {
  return request<TransactionPage>("/transactions/", {
    query: {
      page: filters.page,
      size: filters.size,
      transaction_type: filters.transactionType,
      category: filters.category,
      start_date: filters.startDate,
      end_date: filters.endDate,
    },
  });
}

export function createTransaction(data: NewTransaction): Promise<Transaction> {
  return request<Transaction>("/transactions/", { method: "POST", json: data });
}

export function updateTransaction(id: number, changes: TransactionChanges): Promise<Transaction> {
  return request<Transaction>("/transactions/" + id, { method: "PATCH", json: changes });
}

export function deleteTransaction(id: number): Promise<void> {
  return request<void>("/transactions/" + id, { method: "DELETE" });
}

// ---------- Reports ----------

export function getMonthlyReport(year: number, month: number): Promise<MonthlyReport> {
  return request<MonthlyReport>("/transactions/monthly-report", { query: { year: year, month: month } });
}

// The backend compares two months of the same year only
export function getMonthComparison(year: number, monthOne: number, monthTwo: number): Promise<MonthComparison> {
  return request<MonthComparison>("/transactions/month-comparison", {
    query: { year: year, month_one: monthOne, month_two: monthTwo },
  });
}

// ---------- Assistant (LLM) ----------
// Each user has at most one saved key, so these URLs need no id.

export function getLlmCredentials(): Promise<LlmCredentials> {
  return request<LlmCredentials>("/llm/credentials");
}

export function saveLlmCredentials(data: NewLlmCredentials): Promise<LlmCredentials> {
  return request<LlmCredentials>("/llm/credentials", { method: "POST", json: data });
}

export function updateLlmCredentials(changes: LlmCredentialChanges): Promise<LlmCredentials> {
  return request<LlmCredentials>("/llm/credentials", { method: "PATCH", json: changes });
}

export function deleteLlmCredentials(): Promise<void> {
  return request<void>("/llm/credentials", { method: "DELETE" });
}

export function askAssistant(prompt: string): Promise<ChatReply> {
  return request<ChatReply>("/llm/chat", { method: "POST", json: { user_prompt: prompt } });
}
