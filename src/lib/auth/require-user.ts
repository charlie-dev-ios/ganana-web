import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * ログイン中のユーザーを返す。未ログインなら null。
 * レイアウトと画面の両方から呼ばれるため、1 リクエストにつき 1 回だけ問い合わせる。
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  // getUser は Supabase Auth に問い合わせてトークンを検証する
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/** ログイン中のユーザーを返す。未ログインならログイン画面へリダイレクトする。 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }
  return user;
}
