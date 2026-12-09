import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { CadenceBadge } from "@/components/records/CadenceBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatValue } from "@/lib/records/format";
import { listTrackers } from "@/lib/records/queries";

interface PageProps {
  searchParams: Promise<{ view?: string }>;
}

export default async function TrackersPage({ searchParams }: PageProps) {
  const archived = (await searchParams).view === "archived";
  const trackers = await listTrackers({ archived });

  return (
    <PageContainer>
      <PageHeader
        title="記録項目"
        description="記録したいものと、その記録の形（フィールド）"
        actions={
          <Button asChild>
            <Link href="/trackers/new">記録項目を作成</Link>
          </Button>
        }
      />

      <Tabs value={archived ? "archived" : "active"}>
        <TabsList>
          <TabsTrigger value="active" asChild>
            <Link href="/trackers">使用中</Link>
          </TabsTrigger>
          <TabsTrigger value="archived" asChild>
            <Link href="/trackers?view=archived">アーカイブ</Link>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {trackers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {archived
            ? "アーカイブした記録項目はありません"
            : "記録項目がまだありません"}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>名前</TableHead>
              <TableHead>頻度</TableHead>
              <TableHead>フィールド</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trackers.map((tracker) => (
              <TableRow key={tracker.id}>
                <TableCell>
                  <Link
                    href={`/trackers/${tracker.id}`}
                    className="font-medium hover:underline"
                  >
                    {tracker.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <CadenceBadge cadence={tracker.cadence} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {tracker.fields
                    .map((f) =>
                      f.unit ? formatValue(f.name, `(${f.unit})`) : f.name,
                    )
                    .join("、")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </PageContainer>
  );
}
