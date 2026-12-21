import { spawn } from "node:child_process";
import { once } from "node:events";
import { createReadStream, writeFileSync, renameSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { deduplicateIntervals } from "./parse-health-export";

const sports = new Map(
  Object.entries({
    TraditionalStrengthTraining: "Strength",
    Running: "Running",
    Walking: "Walking",
    Tennis: "Tennis",
    Other: "Other",
    Cycling: "Cycling",
    Hiking: "Hiking",
    Basketball: "Basketball",
  }),
);
type Interval = { start: number; end: number; value: number };
type Series = Map<string, Interval[]>;
function field(line: string, name: string) {
  const value = new RegExp("\\s" + name + '="([^"]*)"').exec(line)?.[1];
  if (!value) throw new Error("Missing " + name);
  return value;
}
function daily(series: Series) {
  return [...series]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, intervals]) => ({
      date,
      value: Math.round(deduplicateIntervals(intervals)),
    }));
}
export async function collectActivity(input: Readable) {
  const deep: Series = new Map(),
    rem: Series = new Map(),
    energy: Series = new Map();
  const sessions = new Map<
    string,
    { date: string; sport: string; minutes: number }
  >();
  let complete = false,
    exported = "";
  for await (const line of createInterface({ input })) {
    if (line.includes("<ExportDate "))
      exported = field(line, "value").slice(0, 10);
    if (line.includes("</HealthData>")) complete = true;
    const workout = line.includes("<Workout ");
    const calories =
      line.includes("<Record ") &&
      line.includes('type="HKQuantityTypeIdentifierActiveEnergyBurned"');
    const sleep =
      line.includes("<Record ") &&
      line.includes('type="HKCategoryTypeIdentifierSleepAnalysis"');
    if (!workout && !calories && !sleep) continue;
    const stage = sleep ? field(line, "value") : "";
    const series = calories
      ? energy
      : stage === "HKCategoryValueSleepAnalysisAsleepDeep"
        ? deep
        : stage === "HKCategoryValueSleepAnalysisAsleepREM"
          ? rem
          : null;
    if (!series && !workout) continue;
    const stamp = field(line, "startDate"),
      start = Date.parse(stamp),
      end = Date.parse(field(line, "endDate"));
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start)
      throw new Error("Invalid interval");
    let date = stamp.slice(0, 10);
    if (workout) {
      const name = field(line, "workoutActivityType").replace(
        /^HKWorkoutActivityType/,
        "",
      );
      const sport = sports.get(name) ?? "Other";
      const minutes = Number(field(line, "duration"));
      if (
        field(line, "durationUnit") !== "min" ||
        !Number.isFinite(minutes) ||
        minutes < 0
      )
        throw new Error("Unexpected workout duration");
      sessions.set([name, start, end].join("/"), {
        date,
        sport,
        minutes: Math.round(minutes * 10) / 10,
      });
      continue;
    }
    if (!series || end === start) continue;
    // Noon-to-noon buckets keep both sides of midnight on the same wake date.
    if (sleep && Number(stamp.slice(11, 13)) >= 12)
      date = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
    const value = calories
      ? Number(field(line, "value"))
      : (end - start) / 60000;
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      (calories && field(line, "unit") !== "kcal")
    )
      throw new Error("Invalid active energy");
    const group = series.get(date) ?? [];
    group.push({ start, end, value });
    series.set(date, group);
  }
  if (!complete || !exported) throw new Error("Incomplete export");
  energy.delete(exported);
  const workouts = [...sessions.values()].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  return {
    exported,
    workouts,
    deep: daily(deep),
    rem: daily(rem),
    energy: daily(energy),
  };
}
async function main() {
  if (!process.argv[2]) throw new Error("Supply export.zip or export.xml");
  const file = resolve(process.argv[2]);
  const child = file.endsWith(".zip")
    ? spawn("unzip", ["-p", file, "*/export.xml"], {
        stdio: ["ignore", "pipe", "inherit"],
      })
    : null;
  const done = child ? once(child, "close") : Promise.resolve([0]);
  const result = await collectActivity(child?.stdout ?? createReadStream(file));
  if ((await done)[0] !== 0) throw new Error("Archive read failed");
  for (const key of ["deep", "rem", "energy", "workouts"] as const) {
    const rows = result[key];
    if (!rows.length) throw new Error("Missing " + key);
    console.log(key, rows.length, rows[0].date, rows.at(-1)?.date);
  }
  if (process.argv.includes("--apply")) {
    const target = "data/activity.json";
    writeFileSync(target + ".tmp", JSON.stringify(result, null, 2) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
    renameSync(target + ".tmp", target);
  }
}
if (process.argv[1] === new URL(import.meta.url).pathname) await main();
