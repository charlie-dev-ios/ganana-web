import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Page from "@/app/(app)/trackers/[id]/entries/[entryId]/page";
import { getEntryHistory } from "@/lib/records/queries";
import { entryVersion, TRACKER } from "@/test/fixtures";

vi.mock("@/lib/records/queries", () => ({
  getTracker: vi.fn(async () => TRACKER),
  getEntryHistory: vi.fn(),
}));
vi.mock("@/lib/records/viewer-timezone", () => ({
  getViewerTimezone: async () => "Asia/Tokyo",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  notFound: vi.fn(),
}));

async function renderPage() {
  render(await Page({ params: Promise.resolve({ id: "t1", entryId: "e1" }) }));
}

describe("記録の詳細画面", () => {
  it("今の値と、すべてのバージョンの履歴を表示する", async () => {
    vi.mocked(getEntryHistory).mockResolvedValue([
      entryVersion({
        id: "v2",
        version: 2,
        values: [{ fieldId: "f1", value: "62.5", unit: "kg" }],
      }),
      entryVersion(),
    ]);
    await renderPage();
    expect(
      screen.getByRole("heading", { name: "記録の詳細" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2026/12/09 07:00", {
        selector: "[data-slot=card-title]",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("v2")).toBeInTheDocument();
    expect(screen.getByText("v1")).toBeInTheDocument();
    expect(screen.getAllByText("62.5 kg")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "編集" })).toBeInTheDocument();
  });

  it("削除済みなら、その印を出し、編集・削除できないようにする", async () => {
    vi.mocked(getEntryHistory).mockResolvedValue([
      entryVersion({ id: "v2", version: 2, deleted: true, values: [] }),
      entryVersion(),
    ]);
    await renderPage();
    expect(screen.getByText("削除済み")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "編集" }),
    ).not.toBeInTheDocument();
  });
});
