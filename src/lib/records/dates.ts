/**
 * 暦の日付（"YYYY-MM-DD"）を扱う関数。
 * 時刻を持たない日付として扱うため、計算は UTC の Date で行う。
 */

const DATE_FORMAT_CACHE = new Map<string, Intl.DateTimeFormat>();

function dateFormatter(timeZone: string) {
  let formatter = DATE_FORMAT_CACHE.get(timeZone);
  if (!formatter) {
    // en-CA は YYYY-MM-DD 形式で出力する
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    DATE_FORMAT_CACHE.set(timeZone, formatter);
  }
  return formatter;
}

/** 時刻を、タイムゾーンでの日付にする */
export function localDateOf(instant: string | Date, timeZone: string): string {
  return dateFormatter(timeZone).format(new Date(instant));
}

/** タイムゾーンでの今日の日付 */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return localDateOf(now, timeZone);
}

function parse(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function format(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + days);
  return format(d);
}

/** 曜日（0 = 日曜） */
export function dayOfWeek(date: string): number {
  return parse(date).getUTCDay();
}

/** 日付が属する週の始まり（日曜日） */
export function weekStart(date: string): string {
  return addDays(date, -dayOfWeek(date));
}

/** 日付が属する月の初日 */
export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

/** 月の初日に月を足し引きする */
export function addMonths(firstOfMonth: string, months: number): string {
  const d = parse(firstOfMonth);
  d.setUTCMonth(d.getUTCMonth() + months);
  return format(d);
}
