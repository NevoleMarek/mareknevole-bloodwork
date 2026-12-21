"use client";
import { useState } from "react";
import activity from "@/data/activity.json";
import { HealthChart } from "./health-chart";
import { getCutoffDate, type Period } from "@/lib/period";
import { chartDateFormatter, formatDisplayDate } from "@/lib/date-format";
import type { WindowDays } from "@/lib/rolling-trend";
import { buckets, palette, type Workout } from "@/lib/workout-buckets";

const number = (n: number) => Math.round(n).toLocaleString("en-US");
const short = (day: string) =>
  formatDisplayDate(day, { month: "short", day: "numeric" });
function WorkoutChart({
  rows,
  start,
  end,
  monthly,
  days,
}: {
  rows: Workout[];
  start: string;
  end: string;
  monthly: boolean;
  days: WindowDays;
}) {
  const [minutes, setMinutes] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const groups = buckets(rows, start, end, monthly, minutes);
  const day = 86400000;
  const points = groups.flatMap((group, index) => {
    const stop = Math.min(Date.parse(group.last) + day, Date.parse(end));
    const from = stop - days * day;
    if (from < Date.parse(activity.workouts[0].date)) return [];
    const total = activity.workouts.reduce((sum, w) => {
      const time = Date.parse(w.date);
      return time >= from && time < stop
        ? sum + (minutes ? w.minutes : 1)
        : sum;
    }, 0);
    return [{ index, value: (total * (monthly ? 30 : 7)) / days }];
  });
  const fit = points.length > 1;
  const sports = [...palette].filter(([name]) =>
    rows.some((row) => row.sport === name),
  );
  const scale = Math.max(
    2,
    Math.ceil(
      Math.max(...groups.map((g) => g.total), ...points.map((p) => p.value)) /
        2,
    ) * 2,
  );
  const axisDate = chartDateFormatter(
    Date.parse(start),
    Date.parse(end),
    monthly,
    monthly,
  );
  const unit = minutes ? "min" : "sessions";
  const duration = rows.reduce((sum, row) => sum + row.minutes, 0);
  const activeDays = new Set(rows.map((row) => row.date)).size;
  function describe(g: (typeof groups)[number]) {
    const range =
      short(g.first) +
      " – " +
      formatDisplayDate(g.last, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    const details = [...g.totals]
      .map(([sport, value]) => sport + " " + number(value))
      .join(" · ");
    return (
      range +
      " · " +
      number(g.total) +
      " " +
      (g.total === 1 && !minutes ? "session" : unit) +
      (details ? " · " + details : "")
    );
  }
  return (
    <article
      className="surface min-w-0 p-4 sm:p-6"
      aria-label="Workout history"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold tracking-tight">Workouts</h3>
          <p className="text-muted mt-1 text-sm">
            {rows.length} sessions · {activeDays} active days ·{" "}
            {number(duration / 60)} hours
          </p>
        </div>
        <div
          role="group"
          aria-label="Workout measure"
          className="flex rounded-full bg-zinc-100 p-1 text-xs font-semibold"
        >
          {["Sessions", "Minutes"].map((item, i) => (
            <button
              type="button"
              key={item}
              aria-pressed={minutes === Boolean(i)}
              onClick={() => setMinutes(Boolean(i))}
              className="min-h-9 rounded-full px-3 aria-pressed:bg-white aria-pressed:shadow-sm"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="text-muted py-8">No workouts in this period.</p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {sports.map(([name, color]) => (
              <span key={name} className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-[3px]"
                  style={{ backgroundColor: color }}
                />
                {name}{" "}
                <strong>
                  {number(
                    groups.reduce(
                      (sum, g) => sum + (g.totals.get(name) ?? 0),
                      0,
                    ),
                  )}
                </strong>
              </span>
            ))}
            {fit && (
              <span className="text-muted inline-flex items-center gap-1.5">
                <span className="w-5 border-t-2 border-dashed border-zinc-800" />
                {days}-day average · {monthly ? "per 30 days" : "per week"}
              </span>
            )}
          </div>
          <div className="relative mt-8 ml-9 h-44">
            {[0, 0.5, 1].map((f) => (
              <div
                key={f}
                aria-hidden="true"
                className="pointer-events-none absolute w-full border-t border-zinc-900/10"
                style={{ bottom: f * 100 + "%" }}
              >
                <span className="text-muted absolute right-full -translate-y-1/2 pr-2 text-xs">
                  {number(f * scale)}
                </span>
              </div>
            ))}
            <div
              className="relative flex h-full justify-around"
              role="group"
              aria-label={monthly ? "Monthly workouts" : "Weekly workouts"}
            >
              {groups.map((g, i) => (
                <button
                  key={g.first}
                  type="button"
                  aria-label={describe(g)}
                  aria-pressed={selected === i}
                  className="flex h-full min-w-0 flex-1 flex-col-reverse items-center rounded-sm hover:bg-zinc-100 focus-visible:outline-2 aria-pressed:bg-zinc-100"
                  onClick={() => setSelected(i)}
                  onFocus={() => setSelected(i)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setSelected(i);
                  }}
                >
                  {sports.map(([name, color]) => {
                    const value = g.totals.get(name);
                    return value ? (
                      <span
                        key={name}
                        className="w-[76%] max-w-14 rounded-[2px]"
                        style={{
                          height: (value / scale) * 100 + "%",
                          backgroundColor: color,
                        }}
                      />
                    ) : null;
                  })}
                </button>
              ))}
            </div>
            {fit && (
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full overflow-hidden"
              >
                {["white", "#242927"].map((color, index) => (
                  <polyline
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                    key={color}
                    points={points
                      .map((p) =>
                        [
                          ((p.index + 0.5) * 100) / groups.length,
                          100 - (p.value * 100) / scale,
                        ].join(","),
                      )
                      .join(" ")}
                    stroke={color}
                    strokeWidth={index ? 2 : 4}
                    strokeLinecap="round"
                    strokeDasharray="7 4"
                  />
                ))}
              </svg>
            )}
          </div>
          <div className="text-muted mt-2 ml-9 flex justify-between text-xs">
            <span>{axisDate(Date.parse(start))}</span>
            <span>{monthly ? "Monthly" : "Weekly"}</span>
            <span>{axisDate(Date.parse(end))}</span>
          </div>
          <p
            aria-live="polite"
            className="mt-4 rounded-xl bg-[#f3f7f5] px-3 py-2.5 text-xs leading-5 text-zinc-700"
          >
            {selected === null
              ? "Select a bar to see the breakdown by activity."
              : describe(groups[selected])}
          </p>
        </>
      )}
    </article>
  );
}

export default function Activity({ period }: { period: Period }) {
  const end = activity.exported;
  const cutoff = getCutoffDate(period, new Date(end));
  const start = cutoff ?? activity.workouts[0].date;
  const rows = activity.workouts.filter((row) => row.date >= start);
  return (
    <div className="mb-4 grid min-w-0 gap-4">
      <WorkoutChart
        key={period}
        days={period === "ALL" ? 60 : 30}
        rows={rows}
        start={start}
        end={end}
        monthly={period === "ALL" || period === "1Y"}
      />
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(
          [
            ["deep", "Deep sleep", "min", "#5145ab"],
            ["rem", "REM sleep", "min", "#367ab8"],
            ["energy", "Active calories", "kcal", "#bc551f"],
          ] as const
        ).map(([metric, label, unit, color]) => {
          const data = activity[metric]
            .filter((row) => !cutoff || row.date >= cutoff)
            .map((row) => ({ ...row, metric, unit }));
          const average =
            data.reduce((sum, row) => sum + row.value, 0) / data.length;
          return (
            <HealthChart
              showYear={period === "ALL" || period === "1Y"}
              key={metric}
              history={activity[metric]}
              days={period === "ALL" ? 60 : 30}
              through={end}
              data={data}
              label={label}
              unit={unit}
              color={color}
              sleep={metric !== "energy"}
              summary={
                metric === "energy" && data.length
                  ? number(average) +
                    " " +
                    unit +
                    " average · " +
                    data.length +
                    " days" +
                    " · latest " +
                    short(data[data.length - 1].date)
                  : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}
