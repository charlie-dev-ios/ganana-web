"use client";

import { CartesianGrid, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";

export interface TrendPoint {
  /** 記録の時刻（ミリ秒） */
  time: number;
  value: number;
}

interface FieldTrendChartProps {
  label: string;
  points: TrendPoint[];
}

const config = {
  value: { label: "値", color: "var(--chart-1)" },
} satisfies ChartConfig;

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** これより短い範囲では、目盛りに時刻も出す */
const SHORT_SPAN = 4 * 24 * 60 * 60 * 1000;

/**
 * フィールドの値の推移。記録 1 件を 1 つの点で示し、点どうしを線でつながない
 * （欠けをなめらかにつないで、埋まっているように見せない）。
 */
export function FieldTrendChart({ label, points }: FieldTrendChartProps) {
  const xDomain = timeDomain(points);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium">{label}</figcaption>
      {points.length === 0 ? (
        <p className="text-sm text-muted-foreground">記録がありません</p>
      ) : (
        <ChartContainer config={config} className="aspect-auto h-48 w-full">
          <ScatterChart margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="time"
              type="number"
              domain={xDomain}
              ticks={evenTicks(xDomain)}
              tickFormatter={(t: number) =>
                (xDomain[1] - xDomain[0] < SHORT_SPAN
                  ? dateTimeFormat
                  : dateFormat
                ).format(t)
              }
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              dataKey="value"
              type="number"
              domain={valueDomain(points)}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <Scatter
              data={points}
              fill="var(--color-value)"
              isAnimationActive={false}
            />
          </ScatterChart>
        </ChartContainer>
      )}
    </figure>
  );
}

const HALF_DAY = 12 * 60 * 60 * 1000;

/** 横軸の範囲。点が 1 つの時刻に集まっていても幅を持たせ、目盛りが重ならないようにする */
function timeDomain(points: TrendPoint[]): [number, number] {
  const times = points.map((p) => p.time);
  const min = Math.min(...times);
  const max = Math.max(...times);
  return [min - HALF_DAY, max + HALF_DAY];
}

/** 範囲を 4 等分する目盛り（重ならない値にする） */
function evenTicks([min, max]: [number, number]): number[] {
  return [0, 1, 2, 3, 4].map((i) => Math.round(min + ((max - min) * i) / 4));
}

/** 縦軸の範囲。値がすべて同じでも幅を持たせる */
function valueDomain(points: TrendPoint[]): [number, number] {
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad =
    max === min ? Math.max(Math.abs(max) * 0.1, 1) : (max - min) * 0.1;
  return [min - pad, max + pad];
}
