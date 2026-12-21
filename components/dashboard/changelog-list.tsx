import { formatDisplayDate } from "@/lib/date-format";
import { changelog } from "@/lib/public-data";
import type { SupplementChangelog } from "@/types/bloodwork";

const actions = [
  {
    pattern: /^(?:added|add)\b/i,
    label: "Added",
    symbol: "+",
    color: "bg-emerald-50 text-emerald-800",
  },
  {
    pattern: /^(?:removed|remove|stopped|discontinued)\b/i,
    label: "Removed",
    symbol: "−",
    color: "bg-rose-50 text-rose-700",
  },
  {
    pattern: /^(?:changed|change|updated|adjusted|modified)\b/i,
    label: "Changed",
    symbol: "↔",
    color: "bg-blue-50 text-blue-700",
  },
];

function Change({ description }: { description: string }) {
  const action = actions.find(({ pattern }) => pattern.test(description));
  const text = action
    ? description.replace(action.pattern, "").replace(/^\s*[:–—-]?\s*/, "")
    : description;
  return (
    <li
      data-testid="changelog-entry"
      className="flex items-start gap-3 py-1.5 text-sm leading-6 text-zinc-800"
    >
      {action && (
        <>
          <span
            aria-hidden="true"
            className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md text-lg leading-none font-semibold ${action.color}`}
          >
            {action.symbol}
          </span>
          <span className="sr-only">{action.label}</span>
        </>
      )}
      <span>{text}</span>
    </li>
  );
}

export function ChangelogList({
  entries = changelog,
}: {
  entries?: SupplementChangelog[];
}) {
  const groups = new Map<string, SupplementChangelog[]>();
  for (const entry of entries) {
    const group = groups.get(entry.date) ?? [];
    group.push(entry);
    groups.set(entry.date, group);
  }
  if (!entries.length)
    return <p className="text-muted text-sm">No changelog entries yet.</p>;
  return (
    <div className="divide-y divide-zinc-900/10">
      {[...groups].map(([date, items]) => (
        <div
          key={date}
          className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-5"
        >
          <time
            dateTime={date}
            data-testid="changelog-date"
            className="data-value text-muted text-sm font-medium sm:pt-1.5 sm:leading-6"
          >
            {formatDisplayDate(date, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </time>
          <ul className="list-none">
            {items.map((entry) => (
              <Change key={entry.id} description={entry.description} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
