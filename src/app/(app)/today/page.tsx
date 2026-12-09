import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { CadenceBadge } from "@/components/records/CadenceBadge";
import { PeriodCells } from "@/components/records/PeriodCells";
import { RecordEntryButton } from "@/components/records/RecordEntryButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CURRENT_PERIOD_LABELS } from "@/lib/records/cadence";
import { todayIn } from "@/lib/records/dates";
import { formatDate } from "@/lib/records/format";
import type { Period } from "@/lib/records/periods";
import { listTrackers } from "@/lib/records/queries";
import { getTrackerSummary } from "@/lib/records/summary";
import type { Tracker } from "@/lib/records/types";
import { getViewerTimezone } from "@/lib/records/viewer-timezone";

/** 今日の画面に並べる期間の数 */
const RECENT_PERIODS = 7;

export default async function TodayPage() {
  const timezone = await getViewerTimezone();
  const today = todayIn(timezone);
  const trackers = await listTrackers({ archived: false });
  const summaries = await Promise.all(
    trackers.map((t) => getTrackerSummary(t, today, timezone, RECENT_PERIODS)),
  );

  return (
    <PageContainer>
      <PageHeader
        title="今日"
        description={`${formatDate(today)}・${timezone}`}
      />

      {trackers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">
              記録項目がまだありません。まず記録したいものを登録しましょう。
            </p>
            <Button asChild>
              <Link href="/trackers/new">記録項目を作成</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {trackers.map((tracker, i) => (
            <li key={tracker.id}>
              <TrackerRow tracker={tracker} {...summaries[i]} />
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

function TrackerRow({
  tracker,
  periods,
  lastEntry,
}: {
  tracker: Tracker;
  periods: Period[];
  lastEntry?: Parameters<typeof RecordEntryButton>[0]["lastEntry"];
}) {
  const current = periods[periods.length - 1];
  const missing = periods.filter((p) => p.state === "missing").length;
  return (
    <Card className="py-4">
      <CardContent className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <Link
              href={`/trackers/${tracker.id}`}
              className="font-medium hover:underline"
            >
              {tracker.name}
            </Link>
            <CadenceBadge cadence={tracker.cadence} />
          </div>
          <p className="text-sm text-muted-foreground">
            {CURRENT_PERIOD_LABELS[tracker.cadence]}:{" "}
            {current.count > 0 ? (
              <span className="font-medium text-foreground">
                {current.count} 件
              </span>
            ) : tracker.cadence === "irregular" ? (
              "記録なし"
            ) : (
              <span className="font-medium text-foreground">未記録</span>
            )}
            {missing > 0 && (
              <span className="ml-3 text-destructive">
                直近の欠け {missing}
              </span>
            )}
          </p>
          <PeriodCells cadence={tracker.cadence} periods={periods} />
        </div>
        <RecordEntryButton tracker={tracker} lastEntry={lastEntry} />
      </CardContent>
    </Card>
  );
}
