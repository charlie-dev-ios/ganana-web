import type { Database } from "@/lib/supabase/database.types";

export type Cadence = Database["public"]["Enums"]["tracker_cadence"];

export const CADENCES: readonly Cadence[] = [
  "daily",
  "weekly",
  "monthly",
  "irregular",
];

export const CADENCE_LABELS: Record<Cadence, string> = {
  daily: "毎日",
  weekly: "毎週",
  monthly: "毎月",
  irregular: "不定期",
};

/** 今の期間の呼び方 */
export const CURRENT_PERIOD_LABELS: Record<Cadence, string> = {
  daily: "今日",
  weekly: "今週",
  monthly: "今月",
  irregular: "今日",
};
