import { Readable } from "node:stream";
import { it, expect } from "vitest";
import { collectActivity } from "./import-activity";
import { buckets, palette } from "../lib/workout-buckets";
import activity from "../data/activity.json";
function sample(lines: string[]) {
  return Readable.from(
    [
      "<HealthData>",
      '<ExportDate value="2026-03-05 10:00:00 +0100"/>',
      ...lines,
      "</HealthData>",
    ].join("\n"),
  );
}
const night = 'type="HKCategoryTypeIdentifierSleepAnalysis"';
const energy = 'type="HKQuantityTypeIdentifierActiveEnergyBurned" unit="kcal"';
const times =
  'startDate="2026-03-03 23:30:00 +0100" endDate="2026-03-04 00:00:00 +0100"';
it("groups sleep across midnight, excludes other stages and counts overlaps once", async () => {
  const deep =
    "<Record " +
    night +
    " " +
    times +
    ' value="HKCategoryValueSleepAnalysisAsleepDeep"/>';
  const next =
    'startDate="2026-03-04 01:00:00 +0100" endDate="2026-03-04 01:20:00 +0100"';
  const later = deep.replace(times, next);
  const data = await collectActivity(
    sample([
      deep,
      deep,
      later,
      later.replace("Deep", "Core"),
      later.replace("Deep", "REM"),
    ]),
  );
  expect(data.deep).toEqual([{ date: "2026-03-04", value: 50 }]);
  expect(data.rem).toEqual([{ date: "2026-03-04", value: 20 }]);
});
it("omits partial export day and workout metadata, ignoring redundant calorie records", async () => {
  const active = "<Record " + energy + " " + times + ' value="24"/>';
  const workout =
    '<Workout workoutActivityType="HKWorkoutActivityTypeTennis" duration="30" durationUnit="min" ' +
    times +
    ' sourceName="PRIVATE"/>';
  const data = await collectActivity(
    sample([
      active,
      active,
      active.replaceAll("03-03", "03-05").replaceAll("03-04", "03-06"),
      workout,
      workout,
      "<WorkoutStatistics " + energy + "/>",
    ]),
  );
  expect(data.energy).toEqual([{ date: "2026-03-03", value: 24 }]);
  expect(data.workouts).toEqual([
    { date: "2026-03-03", sport: "Tennis", minutes: 30 },
  ]);
});
it("groups partial calendar weeks and preserves empty weeks", () => {
  const rows = ["2026-03-01", "2026-03-02", "2026-03-16"].map((date) => ({
    date,
    sport: "Walking",
    minutes: 20,
  }));
  expect(
    buckets(rows, "2026-03-01", "2026-03-16", false, false).map((g) => g.total),
  ).toEqual([1, 1, 0, 1]);
  expect(buckets(rows, "2026-03-02", "2026-03-16", true, true)[0].total).toBe(
    40,
  );
});
it("includes every approved workout in the monthly and weekly totals", () => {
  for (const monthly of [true, false]) {
    const groups = buckets(
      activity.workouts,
      activity.workouts[0].date,
      activity.exported,
      monthly,
      false,
    );
    expect(groups.reduce((a, g) => a + g.total, 0)).toBe(
      activity.workouts.length,
    );
  }
  expect(activity.workouts.every((w) => palette.has(w.sport))).toBe(true);
  for (const rows of [activity.deep, activity.rem, activity.energy]) {
    expect(new Set(rows.map((r) => r.date)).size).toBe(rows.length);
    expect(rows.every((r) => Number.isFinite(r.value) && r.value >= 0)).toBe(
      true,
    );
  }
});
