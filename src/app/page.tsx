import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/require-user";

interface HomeProps {
  searchParams: Promise<{ auth_error?: string }>;
}

/** ログイン画面。ログイン済みなら今日の画面へ進む。 */
export default async function Home({ searchParams }: HomeProps) {
  const { auth_error: authError } = await searchParams;
  const user = await getCurrentUser();
  if (user) {
    redirect("/today");
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-bold sm:text-4xl">Ganana</h1>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        Ganana Web へようこそ
      </p>

      {authError && (
        <p role="alert" className="mt-6 text-sm text-destructive">
          ログインに失敗しました。もう一度お試しください。
        </p>
      )}

      <div className="mt-6">
        <Button asChild>
          {/* Route Handler への遷移のため next/link（プリフェッチあり）ではなく a 要素を使う */}
          <a href="/auth/login">Google でログイン</a>
        </Button>
      </div>
    </div>
  );
}
