import { createReadStream, renameSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { once } from "node:events";
import { health } from "../lib/public-data";
import { parseHealth } from "./parse-health-export";

const path = process.argv[2];
if (!path) throw new Error("Supply an Apple Health export.zip or export.xml");
const file = resolve(path);
const appendOnly = process.argv.includes("--append-only");
const lastDate = health.metrics.at(-1)?.date;
let skippedBackfills = 0;
const child = file.toLowerCase().endsWith(".zip")
  ? spawn("unzip", ["-p", file, "*/export.xml"], {
      stdio: ["ignore", "pipe", "inherit"],
    })
  : null;
const done = child ? once(child, "close") : Promise.resolve([0]);
const allowed = new Map(health.configs.map((c) => [c.metric, c.unit]));
const incoming = await parseHealth(
  child?.stdout ?? createReadStream(file),
  allowed,
);
if ((await done)[0] !== 0 || incoming.metrics.length === 0)
  throw new Error("No usable export");
for (const c of incoming.configs) {
  const existing = health.configs.find((x) => x.metric === c.metric);
  if (existing?.unit !== c.unit || existing.aggregation !== c.aggregation)
    throw new Error("Configuration mismatch for " + c.metric);
}
const existing = new Map(
  health.metrics.map((m) => [m.date + ":" + m.metric, m.value]),
);
let conflicts = 0;
const additions = incoming.metrics.filter((m) => {
  if (!allowed.has(m.metric) || !Number.isFinite(m.value))
    throw new Error("Invalid daily value");
  const old = existing.get(m.date + ":" + m.metric);
  if (old !== undefined && old !== m.value) conflicts++;
  if (appendOnly && lastDate && m.date <= lastDate && old === undefined) {
    skippedBackfills++;
    return false;
  }
  return old === undefined;
});
const metrics = [...health.metrics, ...additions].sort(
  (a, b) => a.date.localeCompare(b.date) || a.metric.localeCompare(b.metric),
);
console.log({
  added: additions.length,
  skippedBackfills,
  existingDifferencesPreserved: conflicts,
  latest: metrics.at(-1)?.date,
});
if (process.argv.includes("--apply") && additions.length) {
  const target = "data/health.json";
  const temp = target + ".tmp";
  writeFileSync(
    temp,
    JSON.stringify({ configs: health.configs, metrics }, null, 2) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  renameSync(temp, target);
} else console.log("No changes written.");
