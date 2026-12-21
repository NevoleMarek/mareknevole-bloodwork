import * as S from "effect/Schema";
import {
  VocabularyEntry,
  Measurement,
  Supplement,
  SupplementChangelog,
  HealthData,
} from "./schemas/domain";
import definitions from "@/data/vocabulary.json";
import readings from "@/data/readings.json";
import active from "@/data/supplements.json";
import changes from "@/data/changelog.json";
import daily from "@/data/health.json";

const decode = S.decodeUnknownSync;
export const vocabulary = decode(S.mutable(S.Array(VocabularyEntry)))(
  definitions,
);
export const panels = decode(
  S.Array(S.Struct({ date: S.String, measurements: S.Array(Measurement) })),
)(readings)
  .slice()
  .sort((a, b) => b.date.localeCompare(a.date));
export const supplements = decode(S.mutable(S.Array(Supplement)))(active);
export const changelog = decode(S.mutable(S.Array(SupplementChangelog)))(
  changes,
);
export const health = decode(HealthData)(daily);
function validDate(date: string) {
  const time = Date.parse(date);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date
  );
}
const keys = new Set(vocabulary.map((v) => v.key));
const metrics = new Map(health.configs.map((c) => [c.metric, c.unit]));
if (
  panels.some((p) => !validDate(p.date)) ||
  health.metrics.some(
    (m, i) =>
      !validDate(m.date) || (i > 0 && m.date < health.metrics[i - 1].date),
  ) ||
  metrics.size !== health.configs.length ||
  vocabulary.some((v) => !v.visible || !/^[-a-zA-Z0-9_]+$/.test(v.key)) ||
  keys.size !== vocabulary.length ||
  panels.some((p) => p.measurements.some((m) => !keys.has(m.vocabularyKey))) ||
  supplements.some((s) => s.stoppedAt !== null) ||
  health.configs.some((c) => !c.visible) ||
  health.metrics.some((m) => metrics.get(m.metric) !== m.unit) ||
  new Set(health.metrics.map((m) => m.date + ":" + m.metric)).size !==
    health.metrics.length
)
  throw new Error("Invalid or non-public dashboard data");
export function trend(key: string) {
  return panels
    .slice()
    .reverse()
    .flatMap((p) =>
      p.measurements
        .filter((m) => m.vocabularyKey === key)
        .map((m) => ({ date: p.date, value: m.value })),
    );
}
