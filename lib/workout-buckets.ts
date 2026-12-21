export type Workout = { date: string; sport: string; minutes: number };
export const palette = new Map(
  Object.entries({
    Strength: "#13755f",
    Tennis: "#d99020",
    Running: "#7161c2",
    Walking: "#398aca",
    Hiking: "#8eac41",
    Cycling: "#cd507d",
    Basketball: "#bf5634",
    Other: "#83949c",
  }),
);
export function buckets(
  rows: Workout[],
  start: string,
  end: string,
  monthly: boolean,
  minutes: boolean,
) {
  const date = new Date(start);
  if (monthly) date.setUTCDate(1);
  else date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  const groups = [];
  let index = 0;
  while (index < rows.length && rows[index].date < start) index++;
  while (date.toISOString().slice(0, 10) <= end) {
    const first = date.toISOString().slice(0, 10);
    if (monthly) date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCDate(date.getUTCDate() + 7);
    const next = date.toISOString().slice(0, 10);
    const totals = new Map<string, number>();
    let total = 0;
    while (
      index < rows.length &&
      rows[index].date < next &&
      rows[index].date <= end
    ) {
      const row = rows[index++];
      const amount = minutes ? row.minutes : 1;
      totals.set(row.sport, (totals.get(row.sport) ?? 0) + amount);
      total += amount;
    }
    const last = new Date(date.getTime() - 86400000).toISOString().slice(0, 10);
    groups.push({
      first: first < start ? start : first,
      last: last > end ? end : last,
      totals,
      total,
    });
  }
  return groups;
}
