import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 認可コードをセッションに交換し、セッションクッキーを発行する。 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/today`);
    }
    console.error("認可コードの交換に失敗", error);
  }
  return NextResponse.redirect(`${origin}/?auth_error=1`);
}
