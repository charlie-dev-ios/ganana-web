/**
 * 日時の入力欄（datetime-local、"YYYY-MM-DDTHH:mm"）と時刻の変換。
 * 入力欄の値は、指定したタイムゾーンでの壁時計の時刻として扱う。
 */

function wallClock(instant: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  );
  return parts as Record<
    "year" | "month" | "day" | "hour" | "minute" | "second",
    string
  >;
}

/** 時刻を、タイムゾーンでの入力欄の値にする */
export function toDateTimeLocal(
  instant: string | Date,
  timeZone: string,
): string {
  const p = wallClock(new Date(instant), timeZone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** タイムゾーンのその時刻での UTC からのずれ（分） */
function offsetMinutes(instant: Date, timeZone: string): number {
  const p = wallClock(instant, timeZone);
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/** 入力欄の値を、タイムゾーンのオフセット付きの時刻（ISO 8601）にする */
export function toOffsetIso(local: string, timeZone: string): string {
  const naiveUtc = new Date(`${local}:00Z`);
  // オフセットはその時刻で決まる（夏時間）。仮の時刻で求めてから、もう一度求め直す
  let offset = offsetMinutes(naiveUtc, timeZone);
  offset = offsetMinutes(
    new Date(naiveUtc.getTime() - offset * 60000),
    timeZone,
  );
  const sign = offset >= 0 ? "+" : "-";
  const abs = Math.abs(offset);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${local}:00${sign}${hh}:${mm}`;
}

/** ブラウザのタイムゾーン */
export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
