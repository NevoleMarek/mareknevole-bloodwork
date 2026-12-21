import * as Schema from "effect/Schema";

export const StatusSchema = Schema.Literals([
  "normal",
  "borderline",
  "high",
  "low",
]).annotate({ identifier: "Status" });
export type Status = typeof StatusSchema.Type;

export const HealthAggregationSchema = Schema.Literals([
  "avg",
  "sum",
  "duration",
]).annotate({ identifier: "HealthAggregation" });

export const ReferenceRange = Schema.Struct({
  min: Schema.Number,
  max: Schema.Number,
}).annotate({ identifier: "ReferenceRange" });
export interface ReferenceRange extends Schema.Schema.Type<
  typeof ReferenceRange
> {
  readonly _schemaModel?: never;
}

export const VocabularyEntry = Schema.Struct({
  key: Schema.String,
  label: Schema.String,
  unit: Schema.String,
  referenceRange: ReferenceRange,
  description: Schema.NullOr(Schema.String),
  featured: Schema.Boolean,
  visible: Schema.Boolean,
  /** Monotonic row version used by authenticated mutations. */
  version: Schema.optionalKey(Schema.Int),
}).annotate({ identifier: "VocabularyEntry" });
export interface VocabularyEntry extends Schema.Schema.Type<
  typeof VocabularyEntry
> {
  readonly _schemaModel?: never;
}

export const Measurement = Schema.Struct({
  vocabularyKey: Schema.String,
  value: Schema.Number,
  unit: Schema.String,
  status: StatusSchema,
}).annotate({ identifier: "Measurement" });
export interface Measurement extends Schema.Schema.Type<typeof Measurement> {
  readonly _schemaModel?: never;
}

export const BiomarkerTrendPoint = Schema.Struct({
  date: Schema.String,
  value: Schema.Number,
}).annotate({ identifier: "BiomarkerTrendPoint" });
export interface BiomarkerTrendPoint extends Schema.Schema.Type<
  typeof BiomarkerTrendPoint
> {
  readonly _schemaModel?: never;
}

export const Supplement = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  dose: Schema.String,
  frequency: Schema.String,
  startedAt: Schema.String,
  stoppedAt: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  updatedAt: Schema.String,
  /** Monotonic row version used by authenticated mutations. */
  version: Schema.optionalKey(Schema.Int),
}).annotate({ identifier: "Supplement" });
export interface Supplement extends Schema.Schema.Type<typeof Supplement> {
  readonly _schemaModel?: never;
}

export const SupplementChangelog = Schema.Struct({
  id: Schema.String,
  date: Schema.String,
  description: Schema.String,
  createdAt: Schema.String,
}).annotate({ identifier: "SupplementChangelog" });
export interface SupplementChangelog extends Schema.Schema.Type<
  typeof SupplementChangelog
> {
  readonly _schemaModel?: never;
}

export const HealthMetric = Schema.Struct({
  date: Schema.String,
  metric: Schema.String,
  value: Schema.Number,
  unit: Schema.String,
}).annotate({ identifier: "HealthMetric" });
export interface HealthMetric extends Schema.Schema.Type<typeof HealthMetric> {
  readonly _schemaModel?: never;
}

export const HealthMetricConfig = Schema.Struct({
  metric: Schema.String,
  label: Schema.String,
  unit: Schema.String,
  aggregation: HealthAggregationSchema,
  visible: Schema.Boolean,
}).annotate({ identifier: "HealthMetricConfig" });
export interface HealthMetricConfig extends Schema.Schema.Type<
  typeof HealthMetricConfig
> {
  readonly _schemaModel?: never;
}

export const HealthData = Schema.Struct({
  metrics: Schema.mutable(Schema.Array(HealthMetric)),
  configs: Schema.mutable(Schema.Array(HealthMetricConfig)),
}).annotate({ identifier: "HealthData" });
export interface HealthData extends Schema.Schema.Type<typeof HealthData> {
  readonly _schemaModel?: never;
}
