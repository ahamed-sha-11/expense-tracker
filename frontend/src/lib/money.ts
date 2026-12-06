// Money helpers. Amounts arrive from the API as strings like "640.00".

export function toNumber(amount: string): number {
  return Number(amount);
}

const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const rupeesAndPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// ₹62,000 for whole amounts, ₹640.50 when there are paise
export function formatMoney(value: number): string {
  if (Number.isInteger(value)) {
    return wholeRupees.format(value);
  }
  return rupeesAndPaise.format(value);
}

// Short labels for chart axes: 0, ₹500, ₹2.5k, ₹20k
export function shortMoney(value: number): string {
  if (value === 0) {
    return "0";
  }
  if (value < 1000) {
    return "₹" + value;
  }
  const thousands = Math.round((value / 1000) * 10) / 10;
  return "₹" + thousands + "k";
}

// The top of a chart axis: a round number at or above the biggest value,
// chosen so that the four gridline steps are round too (5k, 10k, 15k, 20k).
export function niceAxisMax(biggest: number): number {
  if (biggest <= 0) {
    return 1000;
  }

  const roughStep = biggest / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const multipliers = [1, 2, 2.5, 5, 10];

  for (const multiplier of multipliers) {
    const step = multiplier * magnitude;
    if (step * 4 >= biggest) {
      return step * 4;
    }
  }

  return 40 * magnitude;
}

// Share of income that was not spent, or null when nothing came in
export function percentKept(earned: number, spent: number): number | null {
  if (earned <= 0) {
    return null;
  }
  const kept = ((earned - spent) / earned) * 100;
  return Math.round(kept * 10) / 10;
}

// The backend accepts up to 12 digits with 2 decimal places, greater than zero
export function isValidAmount(text: string): boolean {
  const trimmed = text.trim();
  const pattern = /^\d{1,10}(\.\d{1,2})?$/;
  if (!pattern.test(trimmed)) {
    return false;
  }
  return Number(trimmed) > 0;
}
