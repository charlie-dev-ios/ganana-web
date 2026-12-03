import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

interface HomeProps {
  searchParams: Promise<{ auth_error?: string }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const { auth_error: authError } = await searchParams;
  const supabase = await createClient();
  // getUser は Supabase Auth に問い合わせてトークンを検証する
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
        {user ? (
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
        ) : (
          <Button asChild>
            {/* Route Handler への遷移のため next/link（プリフェッチあり）ではなく a 要素を使う */}
            <a href="/auth/login">Google でログイン</a>
          </Button>
        )}
      </div>
    </div>
  );
}
