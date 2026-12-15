import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSessionCookieOptions, getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

/**
 * Server Component / Route Handler 用の Supabase クライアントを作る。
 * リクエストごとに新しく作ること（クライアントを使い回さない）。
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseConfig();

  return createServerClient<Database>(url, anonKey, {
    cookieOptions: getSessionCookieOptions(),
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component からはクッキーを書き込めない。
          // セッションの更新は proxy が担うため、ここでは無視してよい。
        }
      },
    },
  });
}
