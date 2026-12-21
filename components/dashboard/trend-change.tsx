export function TrendChange({
  change,
  unit,
  neutral = false,
}: {
  change: number;
  unit: string;
  neutral?: boolean;
}) {
  const value = change * (unit === "hr" ? 60 : 1);
  const pretty =
    unit === "hr"
      ? "min"
      : unit === "count"
        ? "steps"
        : unit === "count/min"
          ? "bpm"
          : unit;
  const digits = Math.abs(value) < 1 ? 2 : Math.abs(value) < 10 ? 1 : 0;
  const delta = Number(value.toFixed(digits));
  return (
    <span className="text-muted inline-flex items-baseline gap-1">
      <strong
        className={
          neutral
            ? "text-slate-700"
            : delta > 0
              ? "text-emerald-700"
              : delta < 0
                ? "text-red-700"
                : "text-zinc-600"
        }
      >
        <span aria-hidden="true">
          {delta > 0 ? "↑" : delta < 0 ? "↓" : "→"}{" "}
        </span>
        <span className="sr-only">
          {delta > 0 ? "Up " : delta < 0 ? "Down " : "Unchanged "}
        </span>
        {Math.abs(delta).toLocaleString("en-US")} {pretty}
      </strong>{" "}
      vs prior 30 days
    </span>
  );
}
