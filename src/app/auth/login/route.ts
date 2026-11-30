import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Google ログインを開始し、Supabase 経由で Google の認可画面へリダイレクトする。 */
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  const supabase = await createClient();

  // PKCE の code_verifier は Supabase クライアントがクッキーに保存する
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    console.error("ログインの開始に失敗", error);
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }
  return NextResponse.redirect(data.url);
}
