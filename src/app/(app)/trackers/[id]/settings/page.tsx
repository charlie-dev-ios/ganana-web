import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  await params;
  return (
    <PageContainer>
      <PageHeader
        title="記録項目の設定"
        description="名前・頻度・フィールドの変更、アーカイブ、削除"
      />
    </PageContainer>
  );
}
