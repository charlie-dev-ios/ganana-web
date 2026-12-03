import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Supabase 側のセッションを失効させ、クッキーを削除する。
 * POST のみ受け付ける（SameSite=Lax のクッキーは他サイトからの POST に付かないため、CSRF でログアウトさせられない）。
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();

  return NextResponse.redirect(`${request.nextUrl.origin}/`, { status: 303 });
}
