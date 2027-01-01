import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/trackers/[id]/page";
import { getTracker, listRecentEntries } from "@/lib/records/queries";
import { getTrackerSummary } from "@/lib/records/summary";
import { entryVersion, PERIODS, TRACKER } from "@/test/fixtures";

vi.mock("@/lib/records/queries", () => ({
  getTracker: vi.fn(),
  listRecentEntries: vi.fn(),
}));
vi.mock("@/lib/records/summary", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/records/summary")>()),
  getTrackerSummary: vi.fn(),
}));
vi.mock("@/lib/records/viewer-timezone", () => ({
  getViewerTimezone: async () => "Asia/Tokyo",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getTracker).mockResolvedValue(TRACKER);
  vi.mocked(getTrackerSummary).mockResolvedValue({ periods: PERIODS });
  vi.mocked(listRecentEntries).mockResolvedValue([entryVersion()]);
});

async function renderPage() {
  render(await Page({ params: Promise.resolve({ id: "t1" }) }));
}

describe("記録項目の詳細画面", () => {
  it("記録項目の名前を見出しにする", async () => {
    await renderPage();
    expect(
      screen.getByRole("heading", { name: "ベンチプレス" }),
    ).toBeInTheDocument();
  });

  it("記録項目の設定画面へのリンクを置く", async () => {
    await renderPage();
    expect(screen.getByRole("link", { name: "設定" })).toHaveAttribute(
      "href",
      "/trackers/t1/settings",
    );
  });

  it("欠けている期間を押せるようにする（埋め戻し）", async () => {
    await renderPage();
    expect(
      screen.getByRole("button", { name: "12/8(火): 未記録（欠け）" }),
    ).toBeInTheDocument();
  });

  it("記録を、記録の詳細へのリンクとして並べる", async () => {
    await renderPage();
    expect(screen.getByRole("link", { name: /#1/ })).toHaveAttribute(
      "href",
      "/trackers/t1/entries/e1",
    );
  });

  it("はい・いいえのフィールドは、グラフの代わりに件数を示す", async () => {
    vi.mocked(getTracker).mockResolvedValue({
      ...TRACKER,
      fields: [
        { id: "b1", name: "やった", type: "boolean", unit: null, position: 0 },
      ],
    });
    vi.mocked(listRecentEntries).mockResolvedValue([
      entryVersion({
        entryId: "e1",
        values: [{ fieldId: "b1", value: true, unit: null }],
      }),
      entryVersion({
        entryId: "e2",
        values: [{ fieldId: "b1", value: true, unit: null }],
      }),
      entryVersion({
        entryId: "e3",
        values: [{ fieldId: "b1", value: false, unit: null }],
      }),
    ]);
    await renderPage();
    const tally = screen.getByRole("figure", { name: "やった" });
    expect(tally).toHaveTextContent("はい2件");
    expect(tally).toHaveTextContent("いいえ1件");
  });
});
