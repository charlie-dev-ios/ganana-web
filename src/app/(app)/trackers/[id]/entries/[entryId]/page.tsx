import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";

interface PageProps {
  params: Promise<{ id: string; entryId: string }>;
}

export default async function Page({ params }: PageProps) {
  await params;
  return (
    <PageContainer>
      <PageHeader title="記録の詳細" description="現在の値と編集の履歴" />
    </PageContainer>
  );
}
