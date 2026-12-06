import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CategoriesProvider, useCategories } from "./CategoriesContext";

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

function CategoryCount() {
  const { categories, loading } = useCategories();
  if (loading) {
    return <p>loading</p>;
  }
  return <p data-testid="count">{categories.length}</p>;
}

afterEach(function () {
  vi.unstubAllGlobals();
});

describe("CategoriesProvider", function () {
  it("loads every page, because the backend returns at most 100 categories per page", async function () {
    const requestedPages: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async function (input: string) {
        const url = new URL(input);
        const page = Number(url.searchParams.get("page"));
        requestedPages.push(url.searchParams.get("page") + "/" + url.searchParams.get("size"));

        const pageSize = 100;
        const total = 105;
        const start = (page - 1) * pageSize;
        const end = Math.min(start + pageSize, total);
        const items = [];
        for (let index = start; index < end; index++) {
          items.push({ id: index + 1, name: "Category " + (index + 1), is_default: false });
        }
        return jsonResponse(items);
      }),
    );

    render(
      <CategoriesProvider>
        <CategoryCount />
      </CategoriesProvider>,
    );

    expect(await screen.findByTestId("count")).toHaveTextContent("105");
    expect(requestedPages).toEqual(["1/100", "2/100"]);
  });
});
