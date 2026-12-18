import type { Cadence } from "./cadence";
import { BOOLEAN_LABELS } from "./field-type";

/** 値と単位を並べる。数値は入力された桁のまま表示する（原則 2） */
export function formatValue(
  value: string | boolean,
  unit: string | null,
): string {
  if (typeof value === "boolean") return BOOLEAN_LABELS[`${value}`];
  return unit ? `${value} ${unit}` : value;
}

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function partsIn(instant: string, timeZone: string) {
  let formatter = dateTimeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    dateTimeFormatters.set(timeZone, formatter);
  }
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(instant)).map((p) => [p.type, p.value]),
  );
  return parts as Record<"year" | "month" | "day" | "hour" | "minute", string>;
}

/** 記録したタイムゾーンでの日時（例: 2026/12/09 07:05） */
export function formatDateTime(instant: string, timeZone: string): string {
  const p = partsIn(instant, timeZone);
  return `${p.year}/${p.month}/${p.day} ${p.hour}:${p.minute}`;
}

/** 記録したタイムゾーンでの時刻（例: 07:05） */
export function formatTime(instant: string, timeZone: string): string {
  const p = partsIn(instant, timeZone);
  return `${p.hour}:${p.minute}`;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 日付（例: 12/9(水)） */
export function formatDate(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return `${m}/${d}(${weekday})`;
}

/** 期間の始まりの日付を、頻度に合わせて表示する */
export function formatPeriodLabel(cadence: Cadence, key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  switch (cadence) {
    case "weekly":
      return `${m}/${d}〜`;
    case "monthly":
      return `${y}年${m}月`;
    default:
      return formatDate(key);
  }
}
