import type { Cadence } from "./cadence";
import { localDateOf } from "./dates";
import { buildPeriods, type Period } from "./periods";
import { listEntryDates, listRecentEntries } from "./queries";
import type { Entry, Tracker } from "./types";

/** 格子に並べる期間の数 */
export const GRID_PERIODS: Record<Cadence, number> = {
  daily: 28,
  weekly: 12,
  monthly: 12,
  irregular: 28,
};

export interface TrackerSummary {
  periods: Period[];
  lastEntry?: Entry;
}

/** 記録項目の直近の期間ごとの記録の有無と、前回の記録 */
export async function getTrackerSummary(
  tracker: Tracker,
  today: string,
  viewerTimezone: string,
  periodCount: number,
): Promise<TrackerSummary> {
  const empty = buildPeriods({
    cadence: tracker.cadence,
    today,
    startDate: today,
    localDates: [],
    count: periodCount,
  });
  const [localDates, [lastEntry]] = await Promise.all([
    listEntryDates(tracker.id, empty[0].key),
    listRecentEntries(tracker.id, 1),
  ]);
  const periods = buildPeriods({
    cadence: tracker.cadence,
    today,
    startDate: localDateOf(tracker.createdAt, viewerTimezone),
    localDates,
    count: periodCount,
  });
  return { periods, lastEntry };
}
