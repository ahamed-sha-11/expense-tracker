import { describe, expect, it } from "vitest";
import { shouldOpenUpwards } from "./popoverPlacement";

// A button whose top and bottom edges sit at the given heights in an 800px-tall window
function buttonAt(top: number, bottom: number): HTMLElement {
  const button = document.createElement("button");
  button.getBoundingClientRect = function () {
    return { top: top, bottom: bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON: () => ({}) };
  };
  return button;
}

describe("shouldOpenUpwards", function () {
  it("opens below when there is room", function () {
    window.innerHeight = 800;
    expect(shouldOpenUpwards(buttonAt(100, 140), 400)).toBe(false);
  });

  it("opens above when the panel would run off the bottom and there is more room above", function () {
    window.innerHeight = 800;
    expect(shouldOpenUpwards(buttonAt(600, 640), 400)).toBe(true);
  });

  it("stays below when neither side fits but below has more room", function () {
    window.innerHeight = 800;
    expect(shouldOpenUpwards(buttonAt(300, 340), 600)).toBe(false);
  });
});
