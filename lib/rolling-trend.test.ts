import { it, expect } from "vitest";
import { rollingTrend } from "./rolling-trend";
const rows = Array.from({ length: 61 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 11, i + 1)).toISOString().slice(0, 10),
  value: i,
}));
it("includes earlier history on zoom and compares complete 30-day blocks", () => {
  const fit = rollingTrend(rows, rows.slice(30), 30, rows[60].date);
  expect(fit?.averages.get(Date.parse(rows[30].date))).toBeCloseTo(15.5);
  expect(fit?.change).toBe(30);
  expect(fit?.averages.has(Date.parse(rows[29].date))).toBe(false);
});
it("withholds partial windows and ignores missing days", () => {
  expect(rollingTrend(rows.slice(0, 29), rows.slice(0, 29), 30)).toBeNull();
  const sparse = rows.filter((_, i) => i % 5 === 0);
  expect(
    rollingTrend(sparse, sparse, 30)?.averages.get(Date.parse(rows[30].date)),
  ).toBeCloseTo(17.5);
  expect(
    rollingTrend(rows, rows, 60)?.averages.get(Date.parse(rows[59].date)),
  ).toBeCloseTo(29.5);
});
it("does not compare stale or sparse windows", () => {
  expect(rollingTrend(rows, rows, 30, "2026-10-01")?.change).toBeNull();
  expect(rollingTrend([rows[0], rows[60]], rows, 30)).toBeNull();
});
