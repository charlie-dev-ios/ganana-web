import { Settings } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { BooleanFieldTally } from "@/components/records/BooleanFieldTally";
import { CadenceBadge } from "@/components/records/CadenceBadge";
import { EntryList } from "@/components/records/EntryList";
import { FieldTrendChart } from "@/components/records/FieldTrendChart";
import { PeriodGrid } from "@/components/records/PeriodGrid";
import { RecordEntryButton } from "@/components/records/RecordEntryButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { todayIn } from "@/lib/records/dates";
import { getTracker, listRecentEntries } from "@/lib/records/queries";
import { GRID_PERIODS, getTrackerSummary } from "@/lib/records/summary";
import type { Entry, Field } from "@/lib/records/types";
import { getViewerTimezone } from "@/lib/records/viewer-timezone";

/** 一覧とグラフに出す記録の数 */
const RECENT_ENTRIES = 200;

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TrackerPage({ params }: PageProps) {
  const { id } = await params;
  const timezone = await getViewerTimezone();
  const today = todayIn(timezone);
  const tracker = await getTracker(id);
  const [summary, entries] = await Promise.all([
    getTrackerSummary(tracker, today, timezone, GRID_PERIODS[tracker.cadence]),
    listRecentEntries(tracker.id, RECENT_ENTRIES),
  ]);

  return (
    <PageContainer>
      <div className="flex flex-col gap-2">
        <Link
          href="/trackers"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← 記録項目
        </Link>
        <PageHeader
          title={tracker.name}
          actions={
            <>
              <RecordEntryButton
                tracker={tracker}
                lastEntry={summary.lastEntry}
              />
              <Button asChild variant="outline">
                <Link href={`/trackers/${tracker.id}/settings`}>
                  <Settings aria-hidden="true" />
                  設定
                </Link>
              </Button>
            </>
          }
        />
        <div className="flex gap-2">
          <CadenceBadge cadence={tracker.cadence} />
          {tracker.archivedAt && (
            <Badge variant="outline">アーカイブ済み</Badge>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>記録の有無</CardTitle>
          <p className="text-sm text-muted-foreground">
            点線は記録のない期間です。押すとその期間の記録を追加できます
          </p>
        </CardHeader>
        <CardContent>
          <PeriodGrid
            cadence={tracker.cadence}
            periods={summary.periods}
            tracker={tracker}
            lastEntry={summary.lastEntry}
            today={today}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>推移</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          {tracker.fields.map((field) =>
            field.type === "boolean" ? (
              <BooleanFieldTally
                key={field.id}
                label={field.name}
                values={booleanValues(entries, field)}
              />
            ) : (
              <FieldTrendChart
                key={field.id}
                label={
                  field.unit ? `${field.name} (${field.unit})` : field.name
                }
                points={trendPoints(entries, field)}
              />
            ),
          )}
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">記録</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">記録がまだありません</p>
        ) : (
          <EntryList
            trackerId={tracker.id}
            fields={tracker.fields}
            entries={entries}
            viewerTimezone={timezone}
          />
        )}
      </section>
    </PageContainer>
  );
}

/** グラフの点。数値への変換は表示のためだけに行う */
function trendPoints(entries: Entry[], field: Field) {
  return entries
    .flatMap((entry) => {
      const v = entry.values.find((x) => x.fieldId === field.id);
      return typeof v?.value === "string"
        ? [{ time: Date.parse(entry.occurredAt), value: Number(v.value) }]
        : [];
    })
    .reverse();
}

/** はい・いいえのフィールドの値（値のない記録を除く） */
function booleanValues(entries: Entry[], field: Field) {
  return entries.flatMap((entry) => {
    const v = entry.values.find((x) => x.fieldId === field.id);
    return typeof v?.value === "boolean" ? [v.value] : [];
  });
}
