import { Suspense } from "react";
import { ChangelogList } from "@/components/dashboard/changelog-list";
import { HealthGrid } from "@/components/dashboard/health-grid";
import { MetricsSection } from "@/components/dashboard/metrics-section";
import { SectionNav } from "@/components/dashboard/section-nav";
import { SupplementTable } from "@/components/dashboard/supplement-table";
import { formatDisplayDate } from "@/lib/date-format";
import { vocabulary, panels, supplements, health } from "@/lib/public-data";

export default function Home() {
  const latest = panels[0];
  const measurements = panels.flatMap((panel) => panel.measurements);
  const latestDate = latest
    ? formatDisplayDate(latest.date, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const allMetrics = vocabulary
    .filter((e) => e.visible)
    .flatMap((entry) => {
      const measurement = measurements.find(
        (candidate) => candidate.vocabularyKey === entry.key,
      );
      if (!measurement) return [];
      return [
        {
          vocabularyKey: measurement.vocabularyKey,
          label: entry.label,
          value: measurement.value,
          unit: measurement.unit,
          min: entry.referenceRange.min,
          max: entry.referenceRange.max,
          status: measurement.status,
        },
      ];
    });

  const featured = allMetrics.filter((m) => {
    const entry = vocabulary.find((e) => e.key === m.vocabularyKey);
    return entry?.featured;
  });
  const nonFeatured = allMetrics.filter((m) => {
    const entry = vocabulary.find((e) => e.key === m.vocabularyKey);
    return !entry?.featured;
  });

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-[1180px] px-4 pt-4 pb-16 sm:px-6 md:pt-6 lg:px-8 lg:pb-24"
    >
      <header className="surface-elevated px-5 py-6 sm:px-9 sm:py-9">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-[clamp(2rem,9vw,4rem)] leading-[1.15] font-semibold tracking-[-0.05em]">
            Bloodwork
          </h1>
          <a
            href="https://mareknevole.com"
            aria-label="Back to mareknevole.com"
            className="text-accent inline-flex min-h-11 shrink-0 touch-manipulation items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-zinc-800"
          >
            <span aria-hidden="true">←</span>
            <span>
              Back<span className="hidden sm:inline"> to mareknevole.com</span>
            </span>
          </a>
        </div>
        <div className="mt-5 grid gap-4 text-base leading-7 text-pretty text-zinc-700 md:grid-cols-2 md:gap-9">
          <p>
            I built Bloodwork to keep my lab results, daily health measurements,
            and supplement history in one place I control. AI is getting better
            at analyzing data, but it can’t go back and collect it for me. I’m
            starting now so I can use AI to spot patterns across years of my own
            data and make more informed decisions about my health.
          </p>
          <p>
            I’m sharing this to give you a window into how I think about my
            health. If you want your own version, you can point your AI agent at
            this site and tell it what you’d like to track.
          </p>
        </div>
      </header>

      <SectionNav />

      <section id="metrics" className="scroll-mt-32 pt-16">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Latest measurements</p>
            <h2 className="mt-2">Biomarkers</h2>
          </div>
          <p>{latestDate}</p>
        </div>
        <MetricsSection
          featured={featured}
          nonFeatured={nonFeatured}
          vocabulary={vocabulary}
        />
      </section>

      <section id="health" className="scroll-mt-32 pt-20">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Daily signals</p>
            <h2 className="mt-2">Health trends</h2>
          </div>
          <p>
            {health.metrics.length
              ? "Through " +
                formatDisplayDate(
                  health.metrics[health.metrics.length - 1].date,
                  { month: "short", day: "numeric", year: "numeric" },
                )
              : "No health data"}
          </p>
        </div>
        <Suspense fallback={<p>Loading health trends…</p>}>
          <HealthGrid />
        </Suspense>
      </section>

      <section id="supplements" className="scroll-mt-32 pt-20">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Current protocol</p>
            <h2 className="mt-2">Supplement stack</h2>
          </div>
          <p>{supplements.length} active</p>
        </div>
        <div className="surface p-4 sm:p-6">
          <SupplementTable supplements={supplements} />
        </div>
      </section>

      <section id="changelog" className="scroll-mt-32 pt-20">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Protocol history</p>
            <h2 className="mt-2">Changelog</h2>
          </div>
          <p>A record of what changed, and when.</p>
        </div>
        <div className="surface p-5 sm:p-7">
          <ChangelogList />
        </div>
      </section>
    </main>
  );
}
