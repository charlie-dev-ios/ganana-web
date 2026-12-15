import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/today/page";
import { listTrackers } from "@/lib/records/queries";
import { getTrackerSummary } from "@/lib/records/summary";
import { PERIODS, TRACKER } from "@/test/fixtures";

vi.mock("@/lib/records/queries", () => ({ listTrackers: vi.fn() }));
vi.mock("@/lib/records/summary", () => ({ getTrackerSummary: vi.fn() }));
vi.mock("@/lib/records/viewer-timezone", () => ({
  getViewerTimezone: async () => "Asia/Tokyo",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getTrackerSummary).mockResolvedValue({ periods: PERIODS });
});

describe("今日画面", () => {
  it("見出しを描画する", async () => {
    vi.mocked(listTrackers).mockResolvedValue([]);
    render(await Page());
    expect(screen.getByRole("heading", { name: "今日" })).toBeInTheDocument();
  });

  it("記録項目がなければ作成へ案内する", async () => {
    vi.mocked(listTrackers).mockResolvedValue([]);
    render(await Page());
    expect(
      screen.getByRole("link", { name: "記録項目を作成" }),
    ).toHaveAttribute("href", "/trackers/new");
  });

  it("使用中の記録項目ごとに、今の期間の状態と欠け、記録ボタンを表示する", async () => {
    vi.mocked(listTrackers).mockResolvedValue([TRACKER]);
    render(await Page());
    expect(listTrackers).toHaveBeenCalledWith({ archived: false });
    expect(screen.getByRole("link", { name: "ベンチプレス" })).toHaveAttribute(
      "href",
      "/trackers/t1",
    );
    expect(screen.getByText("未記録")).toBeInTheDocument();
    expect(screen.getByText("直近の欠け 1")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "記録する" }),
    ).toBeInTheDocument();
  });
});
