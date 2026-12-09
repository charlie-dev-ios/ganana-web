import Link from "next/link";
import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <PageContainer>
      <PageHeader
        title="記録項目"
        description="使用中・アーカイブ済みの記録項目の一覧"
        actions={
          <Button asChild>
            <Link href="/trackers/new">記録項目を作成</Link>
          </Button>
        }
      />
    </PageContainer>
  );
}
