export const PERIODS = ["1M", "6M", "1Y", "ALL"] as const;

export type Period = (typeof PERIODS)[number];
export function isPeriod(value: string | null): value is Period {
  return value === "1M" || value === "6M" || value === "1Y" || value === "ALL";
}

const months = {
  "1M": 1,
  "6M": 6,
  "1Y": 12,
  ALL: null,
} satisfies Record<Period, number | null>;

export function getCutoffDate(period: Exclude<Period, "ALL">): string;
export function getCutoffDate(period: "ALL"): null;
export function getCutoffDate(period: Period, now?: Date): string | null;
export function getCutoffDate(period: Period, now = new Date()): string | null {
  const m = months[period];
  if (m === null) return null;

  const targetMonth = now.getUTCMonth() - m;
  const lastDayOfTargetMonth = new Date(
    Date.UTC(now.getUTCFullYear(), targetMonth + 1, 0),
  ).getUTCDate();
  const cutoff = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      targetMonth,
      Math.min(now.getUTCDate(), lastDayOfTargetMonth),
    ),
  );
  return cutoff.toISOString().slice(0, 10);
}
