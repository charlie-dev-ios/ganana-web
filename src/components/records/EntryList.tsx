import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatTime, formatValue } from "@/lib/records/format";
import type { Entry, Field } from "@/lib/records/types";

interface EntryListProps {
  trackerId: string;
  fields: Field[];
  /** 新しい順の記録 */
  entries: Entry[];
  viewerTimezone: string;
}

/**
 * 記録を日ごとにまとめて新しい順に並べる。
 * その日の中では古い順に番号をつける（例: 筋トレのセット番号）。
 */
export function EntryList({
  trackerId,
  fields,
  entries,
  viewerTimezone,
}: EntryListProps) {
  const days = groupByDate(entries);
  return (
    <ul className="flex flex-col gap-4">
      {days.map(([date, dayEntries]) => (
        <li key={date} aria-label={formatDate(date)}>
          <h3 className="mb-1 text-sm font-medium text-muted-foreground">
            {formatDate(date)}
            <span className="ml-2 tabular-nums">{dayEntries.length} 件</span>
          </h3>
          <ol className="divide-y rounded-md border">
            {dayEntries.map((entry, i) => (
              <li key={entry.entryId}>
                <Link
                  href={`/trackers/${trackerId}/entries/${entry.entryId}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm hover:bg-muted/50"
                >
                  <span className="w-8 text-muted-foreground tabular-nums">
                    #{i + 1}
                  </span>
                  <span className="tabular-nums">
                    {formatTime(entry.occurredAt, entry.timezone)}
                  </span>
                  {entry.timezone !== viewerTimezone && (
                    <span className="text-xs text-muted-foreground">
                      {entry.timezone}
                    </span>
                  )}
                  <span className="flex flex-1 flex-wrap gap-x-4">
                    {fields.map((field) => {
                      const v = entry.values.find(
                        (x) => x.fieldId === field.id,
                      );
                      return (
                        <span key={field.id}>
                          <span className="mr-1 text-xs text-muted-foreground">
                            {field.name}
                          </span>
                          <span className="font-medium tabular-nums">
                            {v ? formatValue(v.value, v.unit) : "—"}
                          </span>
                        </span>
                      );
                    })}
                  </span>
                  {entry.version > 1 && (
                    <Badge variant="outline">編集済み</Badge>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
}

function groupByDate(entries: Entry[]): [string, Entry[]][] {
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const list = groups.get(entry.localDate) ?? [];
    list.push(entry);
    groups.set(entry.localDate, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, list]) => [
      date,
      [...list].sort(
        (a, b) =>
          Date.parse(a.occurredAt) - Date.parse(b.occurredAt) ||
          Date.parse(a.createdAt) - Date.parse(b.createdAt),
      ),
    ]);
}
