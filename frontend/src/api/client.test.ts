import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, onUnauthorized, readErrorBody, request, saveToken } from "./client";
import { login } from "./endpoints";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status: status, headers: { "Content-Type": "application/json" } });
}

afterEach(function () {
  vi.unstubAllGlobals();
  onUnauthorized(null);
});

describe("readErrorBody", function () {
  it("reads a plain detail message", function () {
    const error = readErrorBody(404, { detail: "Transaction not found" });
    expect(error.message).toBe("Transaction not found");
    expect(error.fieldErrors).toEqual({});
  });

  it("reads the backend's own field error list", function () {
    const error = readErrorBody(422, {
      detail: "Some fields are invalid",
      errors: [{ field: "amount", message: "Input should be greater than 0" }],
    });
    expect(error.message).toBe("Some fields are invalid");
    expect(error.fieldErrors).toEqual({ amount: "Input should be greater than 0" });
  });

  it("reads FastAPI's default error list", function () {
    const error = readErrorBody(422, { detail: [{ loc: ["body", "password"], msg: "Too short" }] });
    expect(error.fieldErrors).toEqual({ password: "Too short" });
  });

  it("hides server error details behind a plain message", function () {
    const error = readErrorBody(500, { detail: "asyncpg UndefinedColumnError: users.timezone" });
    expect(error.message).toBe("Something went wrong on our side. Please try again later.");
    expect(error.message).not.toContain("asyncpg");
  });

  it("falls back to a generic message for an empty body", function () {
    expect(readErrorBody(400, null).message).toBe("Something went wrong. Please try again.");
  });
});

describe("request", function () {
  it("sends the saved token and leaves out empty query values", async function () {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    saveToken("abc123");

    await request("/transactions/", { query: { page: 1, category: null, start_date: "" } });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:8080/transactions/?page=1");
    expect(options.headers.Authorization).toBe("Bearer abc123");
  });

  it("returns nothing for 204 No Content", async function () {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    const result = await request("/transactions/5", { method: "DELETE" });
    expect(result).toBeUndefined();
  });

  it("turns a network failure into a readable error", async function () {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(request("/users/me")).rejects.toThrow("Something went wrong on our side. Please try again later.");
  });

  it("throws ApiError with the backend message", async function () {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(409, { detail: "Email or username already exists" })));
    const promise = request("/users/", { method: "POST", json: {} });
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toThrow("Email or username already exists");
  });

  it("reports an ended session when a request with a token gets 401", async function () {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(401, { detail: "Not authenticated" })));
    const handler = vi.fn();
    onUnauthorized(handler);
    saveToken("expired");

    await expect(request("/users/me")).rejects.toThrow();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not report an ended session for a wrong password", async function () {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(401, { detail: "Invalid email or password" })));
    const handler = vi.fn();
    onUnauthorized(handler);

    await expect(login("demo@example.com", "wrong")).rejects.toThrow("Invalid email or password");
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("login", function () {
  it("sends the email and password as a form, with the email in the username field", async function () {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { access_token: "tok", token_type: "bearer" }));
    vi.stubGlobal("fetch", fetchMock);

    const token = await login("demo@example.com", "secret-pass");

    const options = fetchMock.mock.calls[0][1];
    expect(token).toBe("tok");
    expect(options.method).toBe("POST");
    expect(options.body.toString()).toBe("username=demo%40example.com&password=secret-pass");
  });
});
