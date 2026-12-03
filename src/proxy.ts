import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieOptions,
  getSupabaseConfig,
  type SupabaseConfig,
} from "@/lib/supabase/config";

/**
 * リクエストごとに Supabase のセッションを検証し、期限が近ければ更新する。
 * Server Component はクッキーを書き込めないため、更新はここで行う。
 */
export async function proxy(request: NextRequest) {
  let supabaseConfig: SupabaseConfig;
  try {
    supabaseConfig = getSupabaseConfig();
  } catch (error) {
    // 設定の不備でサイト全体を止めない。認証が必要な処理だけが失敗する
    console.error(error instanceof Error ? error.message : String(error));
    return NextResponse.next({ request });
  }
  const { url, anonKey } = supabaseConfig;
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookieOptions: getSessionCookieOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // セッションを含むレスポンスを CDN にキャッシュさせない
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // createServerClient と getClaims の間に処理を挟まないこと（セッション更新が漏れる）
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
