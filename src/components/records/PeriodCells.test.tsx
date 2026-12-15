import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Period } from "@/lib/records/periods";
import { PeriodCells } from "./PeriodCells";

const periods: Period[] = [
  { key: "2026-12-07", end: "2026-12-07", count: 2, state: "filled" },
  { key: "2026-12-08", end: "2026-12-08", count: 0, state: "missing" },
  { key: "2026-12-09", end: "2026-12-09", count: 0, state: "pending" },
];

describe("PeriodCells", () => {
  it("期間ごとに状態と件数を読み上げられるようにする", () => {
    render(<PeriodCells cadence="daily" periods={periods} />);
    expect(screen.getByLabelText("12/7(月): 2 件")).toBeInTheDocument();
    expect(
      screen.getByLabelText("12/8(火): 未記録（欠け）"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("12/9(水): まだ記録なし")).toBeInTheDocument();
  });

  it("選べるときは、期間を押すとその期間を伝える", async () => {
    const onSelect = vi.fn();
    render(
      <PeriodCells cadence="daily" periods={periods} onSelect={onSelect} />,
    );
    await userEvent.click(screen.getByLabelText("12/8(火): 未記録（欠け）"));
    expect(onSelect).toHaveBeenCalledWith(periods[1]);
  });
});
