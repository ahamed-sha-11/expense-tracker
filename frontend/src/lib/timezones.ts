// The list of timezones for the sign-up and settings picklists.

import type { PicklistOption } from "../components/Picklist";

const FALLBACK_ZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York", "UTC"];

// Chrome still uses some old zone names. The backend accepts both, but people
// know the current ones, so the app shows and saves the current name.
const CURRENT_NAMES: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "Pacific/Enderbury": "Pacific/Kanton",
};

export function currentZoneName(zone: string): string {
  const current = CURRENT_NAMES[zone];
  if (current === undefined) {
    return zone;
  }
  return current;
}

function allZones(): string[] {
  let zones = FALLBACK_ZONES;
  if (typeof Intl.supportedValuesOf === "function") {
    zones = Intl.supportedValuesOf("timeZone");
  }

  const renamed = zones.map(currentZoneName);
  renamed.sort();
  return renamed;
}

// "America/New_York" is stored as is, but shown as "America/New York".
// The current value is always included, even if the browser's list lacks it.
export function timezoneOptions(mustInclude: string): PicklistOption[] {
  const zones = allZones();
  if (!zones.includes(mustInclude)) {
    zones.unshift(mustInclude);
  }

  return zones.map(function (zone) {
    return { value: zone, label: zone.replaceAll("_", " ") };
  });
}

export function browserTimezone(): string {
  const reported = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return currentZoneName(reported);
}
