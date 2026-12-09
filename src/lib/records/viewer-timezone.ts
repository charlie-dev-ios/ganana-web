import { cookies } from "next/headers";
import { TIMEZONE_COOKIE } from "./timezone-cookie";

/** クッキーがまだないとき（最初の表示）のタイムゾーン */
export const DEFAULT_TIMEZONE = "Asia/Tokyo";

export function isValidTimezone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** 閲覧しているタイムゾーン。「今日」の判定に使う */
export async function getViewerTimezone(): Promise<string> {
  const value = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  return value && isValidTimezone(value) ? value : DEFAULT_TIMEZONE;
}
