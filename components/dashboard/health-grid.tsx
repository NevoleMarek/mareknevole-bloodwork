"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { BloodPressureChart } from "@/components/dashboard/blood-pressure-chart";
import { HealthChart } from "@/components/dashboard/health-chart";
import { loadJson } from "@/lib/load-json";
import { getCutoffDate, isPeriod } from "@/lib/period";
import type { Period } from "@/lib/period";
import { PERIODS } from "@/lib/period";
import type { HealthData, HealthMetric } from "@/types/health";

const Activity = dynamic(() => import("./activity"), {
  loading: () => (
    <div className="surface min-h-96 p-5">Loading workouts and sleep…</div>
  ),
});
type HealthState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; data: HealthData; history: HealthMetric[] }
  | { kind: "error" };

export function HealthGrid() {
  const searchParams = useSearchParams();
  return <HealthGridContent requestedPeriod={searchParams.get("period")} />;
}

export function HealthGridContent({
  requestedPeriod,
}: {
  requestedPeriod: string | null;
}) {
  const initialPeriod = isPeriod(requestedPeriod) ? requestedPeriod : "6M";
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const [state, setState] = useState<HealthState>({ kind: "idle" });
  const section = useRef<HTMLDivElement>(null);
  const currentPeriod = useRef<Period>(initialPeriod);
  const isNearViewport = useRef(false);
  const request = useRef<Promise<HealthData> | null>(null);
  const loadPeriod = useCallback((requested: Period) => {
    if (currentPeriod.current === requested) setState({ kind: "loading" });
    request.current ??= loadJson<HealthData>("/health.json");
    request.current
      .then((history) => {
        if (currentPeriod.current !== requested) return;
        const last = history.metrics.at(-1);
        const cutoff = getCutoffDate(
          requested,
          last ? new Date(last.date) : undefined,
        );
        const metrics = cutoff
          ? history.metrics.filter((row) => row.date >= cutoff)
          : history.metrics;
        setState({
          kind: "ready",
          history: history.metrics,
          data: { configs: history.configs, metrics },
        });
      })
      .catch(() => {
        request.current = null;
        if (currentPeriod.current === requested) setState({ kind: "error" });
      });
  }, []);
  useEffect(() => {
    const target = section.current;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        isNearViewport.current = true;
        loadPeriod(currentPeriod.current);
        observer.disconnect();
      },
      { rootMargin: "1000px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadPeriod]);

  useEffect(() => {
    function followBrowserNavigation() {
      const requested = new URL(window.location.href).searchParams.get(
        "period",
      );
      const next = isPeriod(requested) ? requested : "6M";
      if (currentPeriod.current === next) return;

      currentPeriod.current = next;
      setPeriod(next);
      if (isNearViewport.current) loadPeriod(next);
    }

    window.addEventListener("popstate", followBrowserNavigation);
    return () =>
      window.removeEventListener("popstate", followBrowserNavigation);
  }, [loadPeriod]);

  function selectPeriod(next: Period) {
    currentPeriod.current = next;
    setPeriod(next);
    loadPeriod(next);

    const url = new URL(window.location.href);
    if (next === "6M") url.searchParams.delete("period");
    else url.searchParams.set("period", next);
    window.history.replaceState(null, "", url);
  }

  return (
    <div ref={section}>
      <div className="mb-4 flex justify-end">
        <div
          role="group"
          aria-label="Health history period"
          className="flex shrink-0 gap-0.5 rounded-full border border-zinc-900/10 bg-white/75 p-1 text-xs shadow-sm"
        >
          {PERIODS.map((option) => (
            <button
              key={option}
              type="button"
              onPointerDown={(event) => {
                if (event.pointerType !== "touch") loadPeriod(option);
              }}
              onClick={() => selectPeriod(option)}
              aria-pressed={period === option}
              className={`flex min-h-9 min-w-11 items-center justify-center rounded-full px-3 font-semibold ${
                period === option
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:text-zinc-900"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {state.kind === "ready" ? (
        <>
          <Activity period={period} />
          <HealthCharts
            data={state.data}
            history={state.history}
            days={period === "ALL" ? 60 : 30}
            showYear={period === "ALL" || period === "1Y"}
          />
        </>
      ) : state.kind === "error" ? (
        <div className="surface flex min-h-72 flex-col items-center justify-center gap-4 p-6 text-sm text-zinc-600">
          <p>Could not load health trends.</p>
          <button
            type="button"
            className="button-secondary"
            onClick={() => loadPeriod(period)}
          >
            Retry
          </button>
        </div>
      ) : null}
      <div
        className={
          state.kind === "idle" || state.kind === "loading"
            ? "surface text-muted flex min-h-72 items-center justify-center p-6 text-sm"
            : "sr-only"
        }
        role="status"
      >
        {state.kind === "loading"
          ? `Loading ${period} health trends…`
          : state.kind === "idle"
            ? "Health trends load as you approach this section."
            : ""}
      </div>
    </div>
  );
}

function HealthCharts({
  data,
  history,
  days,
  showYear,
}: {
  data: HealthData;
  history: HealthMetric[];
  days: 30 | 60;
  showYear: boolean;
}) {
  const byMetric = useMemo(() => {
    const map = new Map<string, HealthMetric[]>();
    for (const metric of data.metrics) {
      const list = map.get(metric.metric) ?? [];
      list.push(metric);
      map.set(metric.metric, list);
    }
    return map;
  }, [data.metrics]);

  const through = history.at(-1)?.date;
  const full = useMemo(() => {
    const all = new Map<string, HealthMetric[]>();
    for (const m of history) {
      const rows = all.get(m.metric) ?? [];
      rows.push(m);
      all.set(m.metric, rows);
    }
    return all;
  }, [history]);
  const hasBloodPressure =
    data.configs.some(
      (config) => config.metric === "blood_pressure_systolic",
    ) &&
    data.configs.some((config) => config.metric === "blood_pressure_diastolic");
  const singleConfigs = data.configs.filter(
    (config) =>
      config.metric !== "blood_pressure_systolic" &&
      config.metric !== "blood_pressure_diastolic",
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {hasBloodPressure && (
        <BloodPressureChart
          days={days}
          through={through}
          sysHistory={full.get("blood_pressure_systolic")}
          diaHistory={full.get("blood_pressure_diastolic")}
          showYear={showYear}
          systolic={byMetric.get("blood_pressure_systolic") ?? []}
          diastolic={byMetric.get("blood_pressure_diastolic") ?? []}
        />
      )}
      {singleConfigs.map((config) => (
        <HealthChart
          days={days}
          through={through}
          history={full.get(config.metric)}
          showYear={showYear}
          key={config.metric}
          sleep={config.metric === "sleep_analysis"}
          label={config.label}
          unit={config.unit}
          data={byMetric.get(config.metric) ?? []}
        />
      ))}
    </div>
  );
}
