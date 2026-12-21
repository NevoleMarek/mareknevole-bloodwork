export type Sample = { date: string; value: number };
export type WindowDays = 30 | 60;
const day = 86400000;

// Samples are unique per calendar day, sorted oldest first. Include earlier
// history for the left edge, but never substitute zero for missing readings.
export function rollingTrend(
  history: readonly Sample[],
  visible: readonly Sample[],
  days: WindowDays,
  through?: string,
) {
  if (!visible.length || !history.length) return null;
  const first = Date.parse(history[0].date);
  const start = Date.parse(visible[0].date);
  const averages = new Map<number, number>();
  const times = history.map((r) => Date.parse(r.date));
  let sum = 0,
    left = 0;
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    sum += history[i].value;
    while (times[left] <= t - days * day) sum -= history[left++].value;
    const count = i - left + 1;
    if (t >= start && t - first >= (days - 1) * day && count >= 3)
      averages.set(t, sum / count);
  }
  if (averages.size < 2) return null;
  // Compare two complete blocks, ending the day before export.
  const end = through ? Date.parse(through) : times[times.length - 1] + day;
  function meanBefore(stop: number) {
    if (stop - 30 * day < first) return null;
    let n = 0,
      total = 0;
    for (let i = times.length - 1; i >= 0 && times[i] >= stop - 30 * day; i--) {
      if (times[i] < stop) {
        total += history[i].value;
        n++;
      }
    }
    return n >= 3 ? total / n : null;
  }
  const current = meanBefore(end),
    prior = meanBefore(end - 30 * day);
  return {
    averages,
    change: current === null || prior === null ? null : current - prior,
  };
}
