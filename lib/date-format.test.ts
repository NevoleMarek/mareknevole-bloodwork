import { afterEach, describe, expect, it } from "vitest";

import { chartDateFormatter, formatDisplayDate } from "@/lib/date-format";

const originalTimezone = process.env.TZ;

afterEach(() => {
  if (originalTimezone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimezone;
  }
});

describe("formatDisplayDate", () => {
  it.each(["America/Los_Angeles", "Europe/Prague"])(
    "keeps date-only values on the same calendar date in %s",
    (timezone) => {
      process.env.TZ = timezone;

      expect(
        formatDisplayDate("2026-01-10", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      ).toBe("Jan 10, 2026");
    },
  );

  it("preserves local-time behavior for time-bearing values", () => {
    process.env.TZ = "America/Los_Angeles";

    expect(
      formatDisplayDate("2026-01-10T01:30:00Z", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    ).toBe("Jan 9, 2026");
  });
});

describe("chart date labels", () => {
  it("uses compact years for long histories and keeps dates in UTC", () => {
    process.env.TZ = "America/Los_Angeles";
    const ticks = chartDateFormatter(
      Date.parse("2025-01-01"),
      Date.parse("2026-12-01"),
    );
    expect(ticks(Date.parse("2025-01-01"))).toBe("Jan ’25");
    expect(ticks(Date.parse("2026-01-01"))).toBe("Jan ’26");
  });
  it("keeps the day for short histories including New Year", () => {
    const a = Date.parse("2025-12-31"),
      b = Date.parse("2026-01-01");
    expect(chartDateFormatter(a, b)(a)).toBe("Dec 31 ’25");
    expect(chartDateFormatter(b, b)(b)).toBe("Jan 1");
    expect(chartDateFormatter(b, b, true)(b)).toBe("Jan 1 ’26");
  });
});
