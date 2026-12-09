import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";

export default function Page() {
  return (
    <PageContainer>
      <PageHeader
        title="今日"
        description="記録項目ごとに、今日・今週・今月の記録が埋まっているかを表示します"
      />
    </PageContainer>
  );
}
