import type { Cadence } from "./cadence";
import { addDays, addMonths, monthStart, weekStart } from "./dates";

/**
 * 期間の状態
 * - filled: 記録がある
 * - missing: 過去の期間で記録がない（欠け）
 * - pending: 今の期間で、まだ記録がない
 * - outside: 記録項目を作る前の期間で、記録がない
 * - none: 不定期のため欠けとして扱わない（記録がない）
 */
export type PeriodState = "filled" | "missing" | "pending" | "outside" | "none";

export interface Period {
  /** 期間の始まりの日付 */
  key: string;
  /** 期間の終わりの日付 */
  end: string;
  count: number;
  state: PeriodState;
}

/** 日付が属する期間の始まり */
export function periodKeyOf(cadence: Cadence, date: string): string {
  switch (cadence) {
    case "weekly":
      return weekStart(date);
    case "monthly":
      return monthStart(date);
    default:
      return date;
  }
}

function shift(cadence: Cadence, key: string, n: number): string {
  switch (cadence) {
    case "weekly":
      return addDays(key, 7 * n);
    case "monthly":
      return addMonths(key, n);
    default:
      return addDays(key, n);
  }
}

interface BuildPeriodsInput {
  cadence: Cadence;
  /** 閲覧しているタイムゾーンでの今日 */
  today: string;
  /** 記録項目を作った日 */
  startDate: string;
  /** 記録の local_date（1 件につき 1 つ） */
  localDates: string[];
  /** 返す期間の数 */
  count: number;
}

/**
 * 今の期間で終わる、直近の期間ごとの記録の件数と状態を古い順に返す。
 * 欠けは保存せず、ここで計算する（docs/data-model.md「欠けの判定」）。
 */
export function buildPeriods({
  cadence,
  today,
  startDate,
  localDates,
  count,
}: BuildPeriodsInput): Period[] {
  const counts = new Map<string, number>();
  for (const date of localDates) {
    const key = periodKeyOf(cadence, date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const current = periodKeyOf(cadence, today);
  const periods: Period[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const key = shift(cadence, current, -i);
    const end = addDays(shift(cadence, key, 1), -1);
    const n = counts.get(key) ?? 0;
    const state = stateOf({
      cadence,
      count: n,
      end,
      startDate,
      isCurrent: key === current,
    });
    periods.push({ key, end, count: n, state });
  }
  return periods;
}

function stateOf(p: {
  cadence: Cadence;
  count: number;
  end: string;
  startDate: string;
  isCurrent: boolean;
}): PeriodState {
  if (p.count > 0) return "filled";
  if (p.cadence === "irregular") return "none";
  if (p.end < p.startDate) return "outside";
  if (p.isCurrent) return "pending";
  return "missing";
}
