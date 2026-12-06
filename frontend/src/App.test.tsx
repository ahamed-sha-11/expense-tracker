// Whole-app tests: real screens, real router, with the backend replaced by a fake fetch.

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import type { MonthlyReport, Transaction } from "./api/types";
import { saveToken, TOKEN_KEY } from "./api/client";

interface FakeCall {
  method: string;
  path: string;
  search: string;
  body: unknown;
}

const USER = { username: "demo", email: "demo@example.com", timezone: "Asia/Kolkata" };

const CATEGORIES = [
  { id: -3, name: "I owe", is_default: true },
  { id: -2, name: "Owed to me", is_default: true },
  { id: -1, name: "Miscellaneous", is_default: true },
  { id: 4, name: "Groceries", is_default: false },
  { id: 9, name: "Rent", is_default: false },
];

function report(earned: string, spent: string): MonthlyReport {
  return {
    year: 2026,
    month: 11,
    earned: earned,
    spent: spent,
    left: String(Number(earned) - Number(spent)),
    days: [{ day: 1, spent: spent, earned: earned }],
    categories: [
      { category: 9, spent: "18000.00" },
      { category: 4, spent: "8420.00" },
    ],
    owed_to_me: "3200.00",
    i_owe: "850.00",
  };
}

let transactions: Transaction[] = [];
let calls: FakeCall[] = [];
let savedKey: { id: number; masked_key: string; model: string; is_active: boolean } | null = null;
let chatFails = false;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status: status, headers: { "Content-Type": "application/json" } });
}

// A tiny stand-in for the FastAPI backend
async function fakeFetch(input: string, options: RequestInit = {}): Promise<Response> {
  const url = new URL(input);
  const method = options.method ?? "GET";
  let body: unknown = null;
  if (typeof options.body === "string") {
    body = JSON.parse(options.body);
  } else if (options.body instanceof URLSearchParams) {
    body = Object.fromEntries(options.body);
  }
  calls.push({ method: method, path: url.pathname, search: url.search, body: body });

  const headers = (options.headers ?? {}) as Record<string, string>;
  const loggedIn = headers.Authorization === "Bearer good-token";

  if (url.pathname === "/users/login") {
    const form = body as { username: string; password: string };
    if (form.password === "DemoPass2026!") {
      return jsonResponse(200, { access_token: "good-token", token_type: "bearer" });
    }
    return jsonResponse(401, { detail: "Invalid email or password" });
  }

  if (!loggedIn) {
    return jsonResponse(401, { detail: "Not authenticated" });
  }

  if (url.pathname === "/users/me") {
    return jsonResponse(200, USER);
  }
  if (url.pathname === "/users/logout") {
    return new Response(null, { status: 204 });
  }
  if (url.pathname === "/llm/credentials" && method === "GET") {
    if (savedKey === null) {
      return jsonResponse(404, { detail: "No LLM credentials saved" });
    }
    return jsonResponse(200, savedKey);
  }
  if (url.pathname === "/llm/credentials" && method === "POST") {
    const sent = body as { api_key: string; model: string };
    savedKey = { id: 1, masked_key: sent.api_key.slice(0, 4) + "••••" + sent.api_key.slice(-4), model: sent.model, is_active: true };
    return jsonResponse(201, savedKey);
  }
  if (url.pathname === "/llm/credentials" && method === "PATCH" && savedKey !== null) {
    savedKey = { ...savedKey, ...(body as object) };
    return jsonResponse(200, savedKey);
  }
  if (url.pathname === "/llm/chat") {
    if (chatFails) {
      return jsonResponse(502, { detail: "Gemini rejected the request" });
    }
    return jsonResponse(201, { message: "You spent ₹640 on groceries this month." });
  }
  if (url.pathname === "/categories/") {
    return jsonResponse(200, CATEGORIES);
  }
  if (url.pathname === "/transactions/monthly-report") {
    return jsonResponse(200, report("62000.00", "43580.00"));
  }
  if (url.pathname === "/transactions/month-comparison") {
    // Shaped like the backend's MonthOnMonthComparisonResponse: October 58,500 / 47,900 against November 62,000 / 43,580
    return jsonResponse(200, {
      year: 2026,
      month_one: Number(url.searchParams.get("month_one")),
      month_two: Number(url.searchParams.get("month_two")),
      month_one_income: "58500.00",
      month_two_income: "62000.00",
      income_difference: "3500.00",
      month_one_expense: "47900.00",
      month_two_expense: "43580.00",
      expense_difference: "-4320.00",
      month_one_spend_percentage: 81.88,
      month_two_spend_percentage: 70.29,
      spend_percentage_difference: -11.59,
      month_one_savings_percentage: 18.12,
      month_two_savings_percentage: 29.709677,
      savings_percentage_difference: 11.59,
    });
  }
  if (url.pathname === "/transactions/" && method === "GET") {
    return jsonResponse(200, {
      items: transactions,
      total: transactions.length,
      page: 1,
      size: 20,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    });
  }
  if (url.pathname.startsWith("/transactions/") && method === "DELETE") {
    const id = Number(url.pathname.split("/")[2]);
    transactions = transactions.filter(function (transaction) {
      return transaction.id !== id;
    });
    return new Response(null, { status: 204 });
  }

  return jsonResponse(404, { detail: "Not found in fake backend: " + method + " " + url.pathname });
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(function () {
  // Pin "today" to 6 Dec 2026 (India time), so the month shown doesn't depend on when the tests run
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-06T05:00:00Z"));
  calls = [];
  savedKey = null;
  chatFails = false;
  transactions = [
    {
      id: 1,
      amount: "640.00",
      transaction_type: 2,
      category: 4,
      note: "Weekly vegetables",
      transaction_date_time: "2026-11-30T14:00:00Z",
    },
    {
      id: 2,
      amount: "4500.00",
      transaction_type: 1,
      category: -1,
      note: "Freelance logo work",
      transaction_date_time: "2026-11-28T10:30:00Z",
    },
  ];
  vi.stubGlobal("fetch", vi.fn(fakeFetch));
});

afterEach(function () {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function logInAsDemo() {
  const user = userEvent.setup();
  renderApp("/");
  await user.type(await screen.findByRole("textbox", { name: "Email" }), "demo@example.com");
  await user.type(screen.getByLabelText("Password"), "DemoPass2026!");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  await screen.findByRole("region", { name: "Overview" });
  return user;
}

describe("the app", function () {
  it("sends someone who isn't logged in to the log in screen", async function () {
    renderApp("/transactions");
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows the backend's message for a wrong password", async function () {
    const user = userEvent.setup();
    renderApp("/login");

    await user.type(screen.getByRole("textbox", { name: "Email" }), "demo@example.com");
    await user.type(screen.getByLabelText("Password"), "nope");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("logs in and shows the month with its comparison to the month before", async function () {
    await logInAsDemo();

    const summary = await screen.findByRole("region", { name: "This month" });
    expect(within(summary).getByText("₹62,000")).toBeInTheDocument();
    expect(within(summary).getByText(/₹3,500 more than/)).toBeInTheDocument();
    expect(within(summary).getByText(/₹4,320 less than/)).toBeInTheDocument();
    expect(within(summary).getByText("₹18,420")).toBeInTheDocument();
    expect(within(summary).getByText("You kept 29.7% of what came in")).toBeInTheDocument();
    expect(within(summary).getByText("₹3,200")).toBeInTheDocument();

    const recent = screen.getByRole("region", { name: "Recent transactions" });
    expect(within(recent).getByText("Weekly vegetables")).toBeInTheDocument();
    expect(within(recent).getByText("30 Nov, 7:30 pm")).toBeInTheDocument();
    expect(within(recent).getByText("+₹4,500")).toBeInTheDocument();

    // The login token is sent, and the LLM endpoints are never called
    const llmCalls = calls.filter(function (call) {
      return call.path.startsWith("/llm");
    });
    expect(llmCalls).toHaveLength(0);
  });

  it("opens the add dialog from Quick actions, preset for money lent", async function () {
    const user = await logInAsDemo();

    await user.click(await screen.findByRole("button", { name: "Record money lent" }));

    const dialog = screen.getByRole("dialog", { name: "Add transaction" });
    expect(within(dialog).getByRole("button", { name: /category/i })).toHaveTextContent("Owed to me");
  });

  it("deletes a transaction after asking first", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await user.click(await screen.findByRole("button", { name: "Delete Weekly vegetables" }));

    const confirm = screen.getByRole("dialog", { name: "Delete transaction" });
    expect(confirm).toHaveTextContent("This can't be undone.");
    await user.click(within(confirm).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("1 transaction")).toBeInTheDocument();
    expect(screen.queryByText("Weekly vegetables")).not.toBeInTheDocument();

    const deleteCalls = calls.filter(function (call) {
      return call.method === "DELETE";
    });
    expect(deleteCalls).toHaveLength(1);
    expect(deleteCalls[0].path).toBe("/transactions/1");
  });

  it("filters the transaction list through the query string", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await user.click(await screen.findByRole("button", { name: /^type/i }));
    await user.click(screen.getByRole("option", { name: "Income" }));

    const listCalls = calls.filter(function (call) {
      return call.path === "/transactions/" && call.search.includes("transaction_type=1");
    });
    expect(listCalls.length).toBeGreaterThan(0);
    expect(listCalls[0].search).toContain("start_date=");
    expect(listCalls[0].search).toContain("end_date=");
  });

  it("logs out from Settings and returns to the log in screen", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Settings" }));
    expect(await screen.findByRole("button", { name: "Save key" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(localStorage.getItem("budget-tracker-token")).toBeNull();
  });
});

describe("one login per browser", function () {
  it("logs this tab out when another tab logs out", async function () {
    await logInAsDemo();

    // What the browser does in this tab when another tab removes the token
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_KEY, newValue: null }));

    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
  });

  it("logs this tab in when another tab logs in", async function () {
    renderApp("/login");
    await screen.findByRole("heading", { name: "Log in" });

    saveToken("good-token");
    window.dispatchEvent(new StorageEvent("storage", { key: TOKEN_KEY, newValue: "good-token" }));

    expect(await screen.findByRole("region", { name: "Overview" })).toBeInTheDocument();
  });

  it("stays logged in when the page is opened again", async function () {
    saveToken("good-token");
    renderApp("/transactions");
    expect(await screen.findByRole("heading", { name: "Transactions" })).toBeInTheDocument();
  });
});

describe("the assistant", function () {
  it("saves a Gemini key from Settings and shows it masked", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Settings" }));
    await user.type(await screen.findByLabelText("API key"), "AIzaTESTKEY000000kQf");
    await user.type(screen.getByLabelText("Model"), "gemini-2.5-flash");
    await user.click(screen.getByRole("button", { name: "Save key" }));

    expect(await screen.findByText("AIza••••0kQf")).toBeInTheDocument();
    // The backend never checks is_active, so the screen offers no pause or "Active" status
    expect(screen.queryByText("Active")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();

    const saveCall = calls.find(function (call) {
      return call.path === "/llm/credentials" && call.method === "POST";
    });
    expect(saveCall?.body).toEqual({ api_key: "AIzaTESTKEY000000kQf", model: "gemini-2.5-flash" });
  });

  it("asks for a model name, since the backend has no default", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Settings" }));
    expect(await screen.findByLabelText("Model")).toHaveValue("");
    await user.type(screen.getByLabelText("API key"), "AIzaTESTKEY000000kQf");
    await user.click(screen.getByRole("button", { name: "Save key" }));

    expect(screen.getByText(/enter the model name/i)).toBeInTheDocument();
    const saveCalls = calls.filter(function (call) {
      return call.path === "/llm/credentials" && call.method === "POST";
    });
    expect(saveCalls).toHaveLength(0);
  });

  it("refuses a key that is too short without calling the server", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Settings" }));
    await user.type(await screen.findByLabelText("API key"), "short");
    await user.click(screen.getByRole("button", { name: "Save key" }));

    expect(screen.getByText(/paste the whole key/i)).toBeInTheDocument();
    const saveCalls = calls.filter(function (call) {
      return call.path === "/llm/credentials" && call.method === "POST";
    });
    expect(saveCalls).toHaveLength(0);
  });

  it("asks for a key before chatting", async function () {
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Assistant" }));

    expect(await screen.findByRole("link", { name: "Add key in Settings" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Message" })).not.toBeInTheDocument();
  });

  it("sends a question and shows the answer", async function () {
    savedKey = { id: 1, masked_key: "AIza••••0kQf", model: "gemini-2.5-flash", is_active: true };
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Assistant" }));
    await user.type(await screen.findByRole("textbox", { name: "Message" }), "How much on groceries?");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("You spent ₹640 on groceries this month.")).toBeInTheDocument();
    expect(screen.getByText("How much on groceries?")).toBeInTheDocument();

    const chatCall = calls.find(function (call) {
      return call.path === "/llm/chat";
    });
    expect(chatCall?.body).toEqual({ user_prompt: "How much on groceries?" });
  });

  it("says plainly when the assistant fails", async function () {
    savedKey = { id: 1, masked_key: "AIza••••0kQf", model: "gemini-2.5-flash", is_active: true };
    chatFails = true;
    const user = await logInAsDemo();

    await user.click(screen.getByRole("link", { name: "Assistant" }));
    await user.click(await screen.findByRole("button", { name: "What did I spend yesterday?" }));

    const failure = await screen.findByRole("alert");
    expect(failure).toHaveTextContent("The assistant didn't answer. Please try again later.");
    // The backend's technical reason stays off the screen
    expect(failure).not.toHaveTextContent("Gemini rejected the request");
  });
});

describe("month comparison", function () {
  it("uses the backend's month-comparison endpoint for the month before", async function () {
    await logInAsDemo();
    await screen.findByText(/₹3,500 more than November/);

    const comparisonCall = calls.find(function (call) {
      return call.path === "/transactions/month-comparison";
    });
    expect(comparisonCall?.search).toBe("?year=2026&month_one=11&month_two=12");
  });

  it("shows no comparison in January, because the backend compares within one year only", async function () {
    vi.setSystemTime(new Date("2027-01-15T05:00:00Z"));
    await logInAsDemo();

    const summary = await screen.findByRole("region", { name: "This month" });
    expect(within(summary).getAllByText("No comparison with last December")).toHaveLength(2);
    const comparisonCalls = calls.filter(function (call) {
      return call.path === "/transactions/month-comparison";
    });
    expect(comparisonCalls).toHaveLength(0);
  });
});

describe("assistant page address", function () {
  it("lives at /llm", async function () {
    saveToken("good-token");
    renderApp("/llm");
    expect(await screen.findByRole("heading", { name: "Assistant" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Assistant" })).toHaveAttribute("href", "/llm");
  });
});

describe("report year limits", function () {
  it("stops at January 2000, the earliest month the backend's reports accept", async function () {
    vi.setSystemTime(new Date("2000-01-15T05:00:00Z"));
    await logInAsDemo();

    expect(await screen.findByRole("heading", { name: "January 2000" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
  });
});
