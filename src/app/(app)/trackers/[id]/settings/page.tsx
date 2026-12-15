import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { FieldSettings } from "@/components/records/FieldSettings";
import { TrackerDangerZone } from "@/components/records/TrackerDangerZone";
import { TrackerSettingsForm } from "@/components/records/TrackerSettingsForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getTracker } from "@/lib/records/queries";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TrackerSettingsPage({ params }: PageProps) {
  const { id } = await params;
  const tracker = await getTracker(id);

  return (
    <PageContainer>
      <div className="flex flex-col gap-2">
        <Link
          href={`/trackers/${tracker.id}`}
          className="text-sm text-muted-foreground hover:underline"
        >
          ← {tracker.name}
        </Link>
        <PageHeader title="記録項目の設定" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>基本</CardTitle>
        </CardHeader>
        <CardContent>
          <TrackerSettingsForm tracker={tracker} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>フィールド</CardTitle>
          <CardDescription>
            単位を変えても、過去の記録の単位は変わりません
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldSettings trackerId={tracker.id} fields={tracker.fields} />
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>アーカイブと削除</CardTitle>
        </CardHeader>
        <CardContent>
          <TrackerDangerZone tracker={tracker} />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
