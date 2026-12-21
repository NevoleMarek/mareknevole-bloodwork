"use client";

import { useMemo } from "react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { chartDateFormatter, formatDisplayDate } from "@/lib/date-format";
import {
  rollingTrend,
  type Sample,
  type WindowDays,
} from "@/lib/rolling-trend";
import { TrendChange } from "./trend-change";
import { healthValueFormat } from "@/lib/health-metrics";
import { formatDateSpan, formatValueRange } from "@/lib/series-summary";
import type { HealthMetric } from "@/types/health";

export function HealthChart({
  showYear = false,
  days = 30,
  through,
  label,
  unit,
  data,
  history = data,
  color,
  summary,
  sleep = false,
}: {
  showYear?: boolean;
  days?: WindowDays;
  through?: string;
  label: string;
  unit: string;
  data: HealthMetric[];
  history?: Sample[];
  color?: string;
  summary?: string;
  sleep?: boolean;
}) {
  const latest = data.at(-1);
  const neutral = latest?.metric === "resting_heart_rate";
  const stroke = color ?? (neutral ? "#475569" : "var(--accent)");
  const format = healthValueFormat(unit);

  const fit = useMemo(
    () => rollingTrend(history, data, days, through),
    [history, data, days, through],
  );
  const chartData = useMemo(
    () =>
      data.flatMap<{
        date: number;
        value: number | null;
        trend?: number | null;
      }>((row, i) => {
        const date = Date.parse(row.date);
        const point = {
          date,
          value: row.value,
          trend: fit?.averages.get(date) ?? null,
        };
        return sleep && i > 0 && date - Date.parse(data[i - 1].date) > 86400000
          ? [{ date: date - 86400000, value: null }, point]
          : [point];
      }),
    [data, sleep, fit],
  );
  const mean =
    sleep && data.length
      ? data.reduce((sum, row) => sum + row.value, 0) / data.length
      : null;
  const average =
    mean === null
      ? null
      : unit === "min"
        ? Math.round(mean).toString()
        : format(mean);
  return (
    <article className="surface min-w-0 overflow-hidden p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <span className="pt-1 text-xs font-semibold tracking-[0.04em] text-zinc-600 uppercase">
          {label}
        </span>
        {latest && (
          <span className="text-right">
            <span className="data-value text-2xl leading-none font-semibold tracking-[-0.04em] text-zinc-950">
              {average ?? format(latest.value)}
            </span>
            <span className="text-muted ml-1 text-xs">
              {unit}
              {sleep ? " avg" : ""}
            </span>
          </span>
        )}
      </div>
      {fit && (
        <div className="text-muted mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2" style={{ borderColor: stroke }} />
            {days}-day average
          </span>
          {fit.change !== null && (
            <TrendChange neutral={neutral} change={fit.change} unit={unit} />
          )}
        </div>
      )}
      {summary && <p className="text-muted mb-3 text-xs">{summary}</p>}
      {latest ? (
        <div
          role="img"
          aria-label={`${label}, ${formatDateSpan(data.map((d) => d.date))}: ${formatValueRange(data, format)} ${unit}, ${sleep ? "average " + average : "latest " + format(latest.value)}.`}
        >
          <ResponsiveContainer width="100%" height={170}>
            <LineChart data={chartData} accessibilityLayer={false}>
              <XAxis
                dataKey="date"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={chartDateFormatter(
                  chartData[0].date,
                  chartData[chartData.length - 1].date,
                  showYear,
                )}
                interval="preserveStartEnd"
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                tickFormatter={format}
                axisLine={false}
                tickLine={false}
                width="auto"
                domain={["auto", "auto"]}
              />
              <Tooltip
                labelFormatter={(value) =>
                  formatDisplayDate(
                    new Date(Number(value)).toISOString().slice(0, 10),
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    },
                  )
                }
                formatter={(value) => format(Number(value))}
                isAnimationActive={false}
                cursor={{ stroke: "rgba(20, 119, 95, 0.16)" }}
                contentStyle={{
                  fontFamily:
                    '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                  fontSize: 12,
                  border: "1px solid rgba(23, 35, 31, 0.12)",
                  borderRadius: 12,
                  boxShadow: "0 12px 30px rgba(23, 35, 31, 0.12)",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                name={label}
                stroke={stroke}
                strokeOpacity={fit ? 0.42 : 1}
                strokeWidth={fit ? 1.5 : 2.25}
                dot={
                  (sleep && data.length > 1) || data.length > 90
                    ? false
                    : { r: 2.5, fill: stroke, strokeWidth: 0 }
                }
                activeDot={{ r: 4, fill: stroke, strokeWidth: 2 }}
                isAnimationActive={false}
              />
              {fit && (
                <Line
                  type="linear"
                  dataKey="trend"
                  name={days + "-day average"}
                  stroke={stroke}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 3 }}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-muted flex h-[170px] items-center justify-center text-sm">
          No readings in this period.
        </p>
      )}
    </article>
  );
}
