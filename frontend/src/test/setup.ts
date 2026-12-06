import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// jsdom has no layout engine, so it lacks scrollIntoView
Element.prototype.scrollIntoView = function () {};

afterEach(function () {
  cleanup();
  localStorage.clear();
});
