import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";

export default function Page() {
  return (
    <PageContainer>
      <PageHeader
        title="記録項目の作成"
        description="名前・頻度・フィールドを決めて記録項目を作ります"
      />
    </PageContainer>
  );
}
