import { PageContainer } from "@/components/common/PageContainer";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/require-user";

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <PageContainer>
      <PageHeader title="アカウント" />
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm">
          ログイン中: <span className="font-medium">{user.email}</span>
        </p>
        <form action="/auth/logout" method="post">
          <Button type="submit" variant="outline" size="sm">
            ログアウト
          </Button>
        </form>
      </div>
    </PageContainer>
  );
}
