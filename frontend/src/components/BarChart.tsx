// A simple vertical bar chart with a money axis and gridlines.

import type { ChartItem } from "../lib/report";
import { formatMoney, niceAxisMax, shortMoney } from "../lib/money";

interface BarChartProps {
  items: ChartItem[];
  tone: "categories" | "spending";
  emptyText: string;
}

const MAX_BARS = 8;

export function BarChart({ items, tone, emptyText }: BarChartProps) {
  const shown = items.slice(0, MAX_BARS);

  let biggest = 0;
  for (const item of shown) {
    if (item.value > biggest) {
      biggest = item.value;
    }
  }

  if (biggest === 0) {
    return <p className="chart-empty">{emptyText}</p>;
  }

  const axisMax = niceAxisMax(biggest);
  const axisSteps = [4, 3, 2, 1, 0];

  const summary = shown
    .map(function (item) {
      return item.label + " " + formatMoney(item.value);
    })
    .join(", ");

  return (
    <div className="chart figure" role="img" aria-label={summary}>
      <div className="chart-axis" aria-hidden="true">
        {axisSteps.map(function (step) {
          return <span key={step}>{shortMoney((axisMax / 4) * step)}</span>;
        })}
      </div>
      <div className="chart-plot" aria-hidden="true">
        {shown.map(function (item) {
          let barClass = "bar";
          if (tone === "spending") {
            barClass = barClass + " out";
          } else if (item.value === biggest) {
            barClass = barClass + " top";
          }
          const height = (item.value / axisMax) * 100;

          return (
            <div className="bar-col" key={item.label}>
              <div className={barClass} style={{ height: height + "%" }} title={item.label + ": " + formatMoney(item.value)} />
              <span className="bar-label" title={item.label}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
