import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return (
    <PageContainer>
      <PageHeader
        title="記録項目の詳細"
        description="欠けの格子と記録の一覧"
        actions={
          <Button asChild variant="outline">
            <Link href={`/trackers/${id}/settings`}>設定</Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
