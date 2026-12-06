import { afterEach, describe, expect, it, vi } from "vitest";
import { currentZoneName, timezoneOptions } from "./timezones";

afterEach(function () {
  vi.restoreAllMocks();
});

describe("timezoneOptions", function () {
  it("shows underscores as spaces but keeps the stored value", function () {
    const options = timezoneOptions("Asia/Kolkata");
    const newYork = options.find(function (option) {
      return option.value === "America/New_York";
    });
    expect(newYork?.label).toBe("America/New York");
  });

  it("always includes the current value", function () {
    const options = timezoneOptions("Mars/Olympus_Mons");
    expect(options[0].value).toBe("Mars/Olympus_Mons");
  });

  it("lists current names even when the browser uses old ones, like Chrome does", function () {
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue(["Asia/Calcutta", "Europe/London"]);
    const values = timezoneOptions("Europe/London").map(function (option) {
      return option.value;
    });
    expect(values).toEqual(["Asia/Kolkata", "Europe/London"]);
  });
});

describe("currentZoneName", function () {
  it("swaps old zone names for current ones", function () {
    expect(currentZoneName("Asia/Calcutta")).toBe("Asia/Kolkata");
    expect(currentZoneName("Europe/Kiev")).toBe("Europe/Kyiv");
  });

  it("leaves current names alone", function () {
    expect(currentZoneName("Asia/Kolkata")).toBe("Asia/Kolkata");
    expect(currentZoneName("Europe/London")).toBe("Europe/London");
  });
});
