"use client";

import { useState } from "react";
import type { Cadence } from "@/lib/records/cadence";
import type { Period } from "@/lib/records/periods";
import type { Entry, Tracker } from "@/lib/records/types";
import { EntrySheet } from "./EntrySheet";
import { PeriodCells } from "./PeriodCells";

interface PeriodGridProps {
  cadence: Cadence;
  periods: Period[];
  tracker: Pick<Tracker, "id" | "name" | "fields">;
  lastEntry?: Entry;
  /** 今日（閲覧しているタイムゾーン）。今の期間を押したときの日付に使う */
  today: string;
}

/** 期間の格子。期間を押すと、その期間の記録を追加できる（埋め戻し） */
export function PeriodGrid({
  cadence,
  periods,
  tracker,
  lastEntry,
  today,
}: PeriodGridProps) {
  const [date, setDate] = useState<string | null>(null);
  return (
    <>
      <PeriodCells
        cadence={cadence}
        periods={periods}
        showLabels
        onSelect={(period) =>
          // 週・月は期間の始まりの日。ただし今日より先にはしない
          setDate(period.end >= today ? today : period.key)
        }
      />
      <EntrySheet
        open={date !== null}
        onOpenChange={(open) => !open && setDate(null)}
        tracker={tracker}
        lastEntry={lastEntry}
        defaultDate={date ?? undefined}
      />
    </>
  );
}
