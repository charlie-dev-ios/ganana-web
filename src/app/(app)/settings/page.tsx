import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getViewerTimezone } from "@/lib/records/viewer-timezone";

export default async function SettingsPage() {
  const timezone = await getViewerTimezone();
  return (
    <PageContainer>
      <PageHeader title="設定" />
      <Card>
        <CardHeader>
          <CardTitle>日付と時刻</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">タイムゾーン</dt>
            <dd>{timezone}（ブラウザの設定に従います）</dd>
            <dt className="text-muted-foreground">週の始まり</dt>
            <dd>日曜日</dd>
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>エクスポート</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            すべての記録をオープンな形式で書き出せるようにする予定です。
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
