"use client";

import { useRef, useState } from "react";
import type { BiomarkerMetric } from "@/components/dashboard/biomarker-table";
import { BiomarkerTable } from "@/components/dashboard/biomarker-table";
import { MetricCard } from "@/components/dashboard/metric-card";
import type { TrendState } from "@/components/dashboard/trend-panel";
import { TrendPanel } from "@/components/dashboard/trend-panel";
import { loadJson } from "@/lib/load-json";
import type { BiomarkerTrendPoint } from "@/types/bloodwork";
import type { VocabularyEntry } from "@/types/bloodwork";

const MAX_SELECTED = 10;

export function MetricsSection({
  featured,
  nonFeatured,
  vocabulary,
}: {
  featured: BiomarkerMetric[];
  nonFeatured: BiomarkerMetric[];
  vocabulary: VocabularyEntry[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [trends, setTrends] = useState<Record<string, TrendState>>({});
  const pending = useRef(new Set<string>());

  function loadTrend(key: string) {
    if (trends[key]?.kind === "ready" || pending.current.has(key)) return;
    pending.current.add(key);
    setTrends((current) => ({
      ...current,
      [key]: { kind: "loading" },
    }));
    loadJson<{ points: BiomarkerTrendPoint[] }>(
      `/trends/${encodeURIComponent(key)}.json`,
    )
      .then((data) => {
        setTrends((current) => ({
          ...current,
          [key]: { kind: "ready", points: data.points },
        }));
      })
      .catch(() =>
        setTrends((current) => ({
          ...current,
          [key]: { kind: "error" },
        })),
      )
      .finally(() => pending.current.delete(key));
  }

  function toggle(key: string) {
    if (selected.includes(key)) {
      setSelected(selected.filter((candidate) => candidate !== key));
      return;
    }
    if (selected.length >= MAX_SELECTED) return;
    loadTrend(key);
    setSelected([...selected, key]);
  }

  function preloadTrend(key: string, pointerType: string) {
    if (pointerType === "touch") return;
    if (selected.includes(key) || selected.length >= MAX_SELECTED) return;
    loadTrend(key);
  }

  const allMetrics = [...featured, ...nonFeatured].sort((a, b) =>
    a.label.localeCompare(b.label, "en"),
  );
  function toggleCard(key: string) {
    if (!selected.includes(key) && selected.length < MAX_SELECTED) {
      const button = document.getElementById("biomarker-" + key);
      button?.focus({ preventScroll: true });
      button?.scrollIntoView?.({ block: "center" });
    }
    toggle(key);
  }

  const limitReached = selected.length >= MAX_SELECTED;

  return (
    <>
      <div className="grid grid-cols-1 gap-3 min-[370px]:grid-cols-2 md:grid-cols-4 md:gap-4">
        {featured.map((m) => (
          <button
            key={m.vocabularyKey}
            onPointerDown={(event) =>
              preloadTrend(m.vocabularyKey, event.pointerType)
            }
            onClick={() => toggleCard(m.vocabularyKey)}
            type="button"
            aria-pressed={selected.includes(m.vocabularyKey)}
            aria-disabled={
              (limitReached && !selected.includes(m.vocabularyKey)) || undefined
            }
            className={`min-w-0 rounded-3xl text-left ${
              selected.includes(m.vocabularyKey)
                ? "[&>div]:border-accent [&>div]:shadow-[0_0_0_3px_rgba(20,119,95,0.1)]"
                : ""
            }`}
          >
            <MetricCard
              label={m.label}
              value={m.value}
              unit={m.unit}
              min={m.min}
              max={m.max}
              status={m.status}
            />
          </button>
        ))}
      </div>

      {allMetrics.length > 0 && (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-zinc-800">
              All biomarkers
            </h3>
            <p className="text-muted text-xs">
              {limitReached
                ? `${selected.length} of ${MAX_SELECTED} selected. Remove one to add another.`
                : `Select up to ${MAX_SELECTED} to compare`}
            </p>
          </div>
          <BiomarkerTable
            metrics={allMetrics}
            renderTrend={(key) => (
              <TrendPanel
                selectedKeys={[key]}
                trends={trends}
                vocabulary={vocabulary}
                onRetry={loadTrend}
                onRemove={() => {
                  toggle(key);
                  document
                    .getElementById("biomarker-" + key)
                    ?.focus({ preventScroll: true });
                }}
              />
            )}
            selected={selected}
            limitReached={limitReached}
            onToggle={toggle}
            onIntent={preloadTrend}
          />
        </div>
      )}
    </>
  );
}
