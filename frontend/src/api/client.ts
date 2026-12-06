// A small wrapper around fetch that adds the login token and turns
// backend errors into one ApiError type the screens can show.

const API_URL: string = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8080";

export const TOKEN_KEY = "budget-tracker-token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Called whenever the backend says the token is missing or expired (401)
let unauthorizedHandler: (() => void) | null = null;

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

interface FieldErrorItem {
  field: string;
  message: string;
}

interface FastApiErrorItem {
  loc: (string | number)[];
  msg: string;
}

// The backend sends errors in three shapes:
//   {"detail": "Transaction not found"}
//   {"detail": "Some fields are invalid", "errors": [{"field": "amount", "message": "..."}]}
//   {"detail": [{"loc": ["body", "amount"], "msg": "..."}]}   (FastAPI's default)
// What people using the app see when the server is down or crashes. The technical reason goes to
// the browser console for developers, never on screen.
export const SERVER_PROBLEM_MESSAGE = "Something went wrong on our side. Please try again later.";

export function readErrorBody(status: number, body: unknown): ApiError {
  let message = "Something went wrong. Please try again.";
  const fieldErrors: Record<string, string> = {};

  // A server error's details mean nothing to the person using the app
  if (status >= 500) {
    console.error("Server error " + status, body);
    return new ApiError(status, SERVER_PROBLEM_MESSAGE, fieldErrors);
  }

  if (body === null || typeof body !== "object") {
    return new ApiError(status, message, fieldErrors);
  }

  const data = body as { detail?: unknown; errors?: unknown };

  if (typeof data.detail === "string") {
    message = data.detail;
  }

  if (Array.isArray(data.errors)) {
    for (const item of data.errors as FieldErrorItem[]) {
      fieldErrors[item.field] = item.message;
    }
  }

  if (Array.isArray(data.detail)) {
    message = "Some fields are invalid";
    for (const item of data.detail as FastApiErrorItem[]) {
      const fieldName = item.loc.slice(1).join(".");
      fieldErrors[fieldName] = item.msg;
    }
  }

  return new ApiError(status, message, fieldErrors);
}

interface RequestOptions {
  method?: string;
  json?: unknown;
  form?: URLSearchParams;
  query?: Record<string, string | number | null>;
}

export function buildUrl(path: string, query?: Record<string, string | number | null>): string {
  const url = new URL(API_URL + path);

  if (query !== undefined) {
    for (const key of Object.keys(query)) {
      const value = query[key];
      if (value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let body: string | URLSearchParams | undefined = undefined;

  const token = getToken();
  if (token !== null) {
    headers["Authorization"] = "Bearer " + token;
  }

  if (options.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.json);
  }

  if (options.form !== undefined) {
    body = options.form;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers: headers,
      body: body,
    });
  } catch (problem) {
    // The server is down, or it crashed and its reply had no cross-origin headers.
    // Developers: check the backend is running and read its logs.
    console.error("No answer from " + path, problem);
    throw new ApiError(0, SERVER_PROBLEM_MESSAGE, {});
  }

  // Only a request that carried a token can mean "your session ended".
  // A wrong password on the login form is also a 401, but has no token.
  const sessionEnded = response.status === 401 && token !== null;
  if (sessionEnded && unauthorizedHandler !== null) {
    unauthorizedHandler();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    throw readErrorBody(response.status, parsed);
  }

  return parsed as T;
}
