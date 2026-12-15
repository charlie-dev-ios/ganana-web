"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { browserTimezone } from "@/lib/records/input-time";
import { TIMEZONE_COOKIE as COOKIE } from "@/lib/records/timezone-cookie";

/**
 * ブラウザのタイムゾーンをクッキーに保存する。
 * サーバーは「今日」を閲覧しているタイムゾーンで判定するために使う。
 */
export function TimezoneSync() {
  const router = useRouter();
  useEffect(() => {
    const timezone = browserTimezone();
    const current = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    if (current && decodeURIComponent(current) === timezone) return;
    // biome-ignore lint/suspicious/noDocumentCookie: 読み取りだけのサーバー用の設定で、HttpOnly は不要
    document.cookie = `${COOKIE}=${encodeURIComponent(timezone)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [router]);
  return null;
}
