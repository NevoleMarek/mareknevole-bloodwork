import { Fragment, type ReactNode } from "react";
import { RangeBar } from "./range-bar";
import { statusLabel } from "@/components/dashboard/metric-card";
import type { Status } from "@/types/bloodwork";

export type BiomarkerMetric = {
  vocabularyKey: string;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  status: Status;
};

export function BiomarkerTable({
  metrics,
  selected,
  limitReached,
  onToggle,
  onIntent,
  renderTrend,
}: {
  metrics: BiomarkerMetric[];
  renderTrend?: (key: string) => ReactNode;
  selected: string[];
  limitReached: boolean;
  onToggle: (key: string) => void;
  onIntent: (key: string, pointerType: string) => void;
}) {
  return (
    <div>
      <table className="biomarker-table w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-2xl border border-zinc-900/10 bg-white">
        <caption className="sr-only">
          Latest biomarker values and reference ranges. Select a row to add its
          trend.
        </caption>
        <thead>
          <tr className="text-muted text-xs font-semibold tracking-[0.07em] uppercase">
            <th
              scope="col"
              className="w-[36%] py-3 pl-3 text-left font-semibold sm:pl-5"
            >
              Biomarker
            </th>
            <th scope="col" className="px-3 py-3 text-center font-semibold">
              Result &amp; reference range
            </th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => (
            <Fragment key={m.vocabularyKey}>
              <tr
                onPointerDown={(event) =>
                  onIntent(m.vocabularyKey, event.pointerType)
                }
                onClick={() => onToggle(m.vocabularyKey)}
                className={`cursor-pointer ${
                  selected.includes(m.vocabularyKey)
                    ? "bg-zinc-50 shadow-[inset_3px_0_0_var(--accent)]"
                    : "bg-white"
                }`}
              >
                <td className="border-t border-zinc-900/5 pl-3 sm:pl-5">
                  <button
                    type="button"
                    id={"biomarker-" + m.vocabularyKey}
                    aria-expanded={selected.includes(m.vocabularyKey)}
                    aria-controls={
                      selected.includes(m.vocabularyKey)
                        ? "trend-" + m.vocabularyKey
                        : undefined
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggle(m.vocabularyKey);
                    }}
                    aria-pressed={selected.includes(m.vocabularyKey)}
                    aria-disabled={
                      (limitReached && !selected.includes(m.vocabularyKey)) ||
                      undefined
                    }
                    aria-label={`${m.label}: ${m.value} ${m.unit}, ${statusLabel[m.status]}, reference ${m.min} to ${m.max}. ${selected.includes(m.vocabularyKey) ? "Collapse trend" : "Expand trend"}`}
                    className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg text-left [overflow-wrap:anywhere]"
                  >
                    <span className="text-sm font-semibold">{m.label}</span>
                    <span className="text-muted mt-0.5 text-xs">{m.unit}</span>
                  </button>
                </td>
                <td className="border-t border-zinc-900/5 px-3 py-2.5 sm:px-6">
                  <div className="mx-auto max-w-md">
                    <RangeBar
                      value={m.value}
                      min={m.min}
                      max={m.max}
                      status={m.status}
                      readingLabel={statusLabel[m.status]}
                    />
                  </div>
                </td>
              </tr>
              {selected.includes(m.vocabularyKey) && renderTrend && (
                <tr id={"trend-" + m.vocabularyKey}>
                  <td
                    colSpan={2}
                    className="bg-zinc-50 px-1 pb-2 sm:px-3 sm:pb-3"
                  >
                    {renderTrend(m.vocabularyKey)}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
