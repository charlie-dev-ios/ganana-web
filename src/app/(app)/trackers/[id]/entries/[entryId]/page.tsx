import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { EntryActions } from "@/components/records/EntryActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatValue } from "@/lib/records/format";
import { getEntryHistory, getTracker } from "@/lib/records/queries";
import type { Entry, Field } from "@/lib/records/types";
import { getViewerTimezone } from "@/lib/records/viewer-timezone";

interface PageProps {
  params: Promise<{ id: string; entryId: string }>;
}

const SOURCE_LABELS: Record<string, string> = { manual: "手入力" };

export default async function EntryPage({ params }: PageProps) {
  const { id, entryId } = await params;
  const [tracker, history, timezone] = await Promise.all([
    getTracker(id),
    getEntryHistory(id, entryId),
    getViewerTimezone(),
  ]);
  const latest = history[0];
  // 削除済みなら、削除する直前のバージョンの値を見せる
  const shown = latest.deleted ? history.find((v) => !v.deleted) : latest;

  return (
    <PageContainer>
      <div className="flex flex-col gap-2">
        <Link
          href={`/trackers/${tracker.id}`}
          className="text-sm text-muted-foreground hover:underline"
        >
          ← {tracker.name}
        </Link>
        <PageHeader
          title="記録の詳細"
          actions={
            !latest.deleted && <EntryActions tracker={tracker} entry={latest} />
          }
        />
        {latest.deleted && (
          <Badge variant="destructive" className="self-start">
            削除済み
          </Badge>
        )}
      </div>

      {shown && (
        <Card>
          <CardHeader>
            <CardTitle className="tabular-nums">
              {formatDateTime(shown.occurredAt, shown.timezone)}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {shown.timezone}・{SOURCE_LABELS[shown.source] ?? shown.source}
              {shown.timezone !== timezone && (
                <>
                  （あなたの時刻: {formatDateTime(shown.occurredAt, timezone)}）
                </>
              )}
            </p>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              {tracker.fields.map((field) => (
                <div key={field.id} className="contents">
                  <dt className="text-sm text-muted-foreground">
                    {field.name}
                  </dt>
                  <dd className="text-lg font-medium tabular-nums">
                    {valueText(shown, field)}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">履歴</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>バージョン</TableHead>
              <TableHead>保存した日時</TableHead>
              <TableHead>記録の日時</TableHead>
              {tracker.fields.map((f) => (
                <TableHead key={f.id}>{f.name}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.map((version) => (
              <TableRow key={version.id}>
                <TableCell className="tabular-nums">
                  v{version.version}
                  {version.deleted && (
                    <Badge variant="destructive" className="ml-2">
                      削除
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="tabular-nums">
                  {formatDateTime(version.createdAt, timezone)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {version.deleted
                    ? "—"
                    : formatDateTime(version.occurredAt, version.timezone)}
                </TableCell>
                {tracker.fields.map((f) => (
                  <TableCell key={f.id} className="tabular-nums">
                    {version.deleted ? "—" : valueText(version, f)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </PageContainer>
  );
}

function valueText(entry: Entry, field: Field) {
  const v = entry.values.find((x) => x.fieldId === field.id);
  return v ? formatValue(v.value, v.unit) : "—";
}
