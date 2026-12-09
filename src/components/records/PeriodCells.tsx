import type { Cadence } from "@/lib/records/cadence";
import { formatPeriodLabel } from "@/lib/records/format";
import type { Period, PeriodState } from "@/lib/records/periods";
import { cn } from "@/lib/utils";

const STATE_LABELS: Record<PeriodState, string> = {
  filled: "",
  missing: "未記録（欠け）",
  pending: "まだ記録なし",
  outside: "記録項目の作成前",
  none: "記録なし",
};

const STATE_CLASSES: Record<PeriodState, string> = {
  filled: "bg-primary text-primary-foreground",
  missing: "border-2 border-dashed border-destructive text-destructive",
  pending: "border-2 border-dashed border-muted-foreground/50",
  outside: "bg-muted/40 text-muted-foreground/50",
  none: "border border-border text-muted-foreground",
};

interface PeriodCellsProps {
  cadence: Cadence;
  periods: Period[];
  /** 指定すると、期間を押せるようになる（埋め戻し） */
  onSelect?: (period: Period) => void;
  /** 期間の表示（日付など）をセルの中に出す */
  showLabels?: boolean;
  className?: string;
}

/** 期間ごとの記録の有無を並べる。欠けは点線の枠で示し、隠さない（原則 3） */
export function PeriodCells({
  cadence,
  periods,
  onSelect,
  showLabels = false,
  className,
}: PeriodCellsProps) {
  return (
    <ul className={cn("flex flex-wrap gap-1", className)}>
      {periods.map((period) => {
        const label = `${formatPeriodLabel(cadence, period.key)}: ${
          period.count > 0 ? `${period.count} 件` : STATE_LABELS[period.state]
        }`;
        const cellClass = cn(
          "flex items-center justify-center rounded-sm text-xs tabular-nums",
          showLabels ? "h-12 min-w-14 flex-col px-1" : "size-5",
          STATE_CLASSES[period.state],
        );
        const content = showLabels ? (
          <>
            <span className="text-[10px] opacity-80">
              {formatPeriodLabel(cadence, period.key)}
            </span>
            <span className="font-medium">
              {period.count > 0 ? period.count : "—"}
            </span>
          </>
        ) : null;
        return (
          <li key={period.key}>
            {onSelect ? (
              <button
                type="button"
                aria-label={label}
                title={label}
                className={cn(
                  cellClass,
                  "cursor-pointer outline-offset-2 hover:opacity-80",
                )}
                onClick={() => onSelect(period)}
              >
                {content}
              </button>
            ) : (
              <span
                role="img"
                aria-label={label}
                title={label}
                className={cellClass}
              >
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
