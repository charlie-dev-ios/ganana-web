import type { CookieOptions } from "@supabase/ssr";
import { z } from "zod";

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.url({ error: "SUPABASE_URL は URL である必要があります" }),
  SUPABASE_ANON_KEY: z
    .string({ error: "SUPABASE_ANON_KEY が未設定です" })
    .min(1, { error: "SUPABASE_ANON_KEY が未設定です" }),
});

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * 環境変数から Supabase の接続設定を読み込む。
 * サーバー側でのみ使うため NEXT_PUBLIC_ プレフィックスは付けない。
 */
export function getSupabaseConfig(
  env: Record<string, string | undefined> = process.env,
): SupabaseConfig {
  const result = supabaseEnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(" / ");
    throw new Error(`Supabase の設定が不正です: ${problems}`);
  }
  return {
    url: result.data.SUPABASE_URL,
    anonKey: result.data.SUPABASE_ANON_KEY,
  };
}

/**
 * Supabase のセッション（アクセストークン / リフレッシュトークン）を載せるクッキーの属性。
 * Supabase クライアントはサーバー側でのみ使うため HttpOnly とし、ブラウザの JavaScript から読めないようにする。
 */
export function getSessionCookieOptions(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): CookieOptions {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax",
    path: "/",
  };
}
